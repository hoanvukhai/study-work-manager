import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { User } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { MailService } from '../mail/mail.service';
import { APP_NAME } from '../common/brand';
import { APP_TIMEZONE_OFFSET_MIN } from '../common/timezone';
import { ensureDefaultSpace } from '../space/default-space';
import { passwordProblem } from './password-policy';
import { hashPassword } from './password-hash';
import { linkMailAllowed, RESET_MAX_PER_DAY } from './link-mail';
import { GOOGLE_VERIFIER, GoogleIdentity, GoogleVerifier } from './google-verifier';
import { isSafeHttpUrl } from '../common/safe-url';
import { TwoFactorService } from './two-factor.service';
import { derivedKey } from './secret-box';
export { RESET_COOLDOWN_SECONDS, RESET_MAX_PER_DAY } from './link-mail';
import { createHash, randomBytes } from 'crypto';

function formatVnTime(d: Date): string {
  const vn = new Date(d.getTime() + APP_TIMEZONE_OFFSET_MIN * 60_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())} ${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()}`;
}

/** Sai mật khẩu quá số lần này thì khoá đăng nhập tạm thời (FR-AUTH-10). */
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;
/** Liên kết đặt lại mật khẩu hết hạn sau ngần này phút. */
export const RESET_TOKEN_MINUTES = 30;
export const FORGOT_PASSWORD_MESSAGE = 'Nếu email này đã đăng ký, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.';
/** Liên kết xác thực email hết hạn sau ngần này giờ (QD-94). Thư xác thực dùng chung giới hạn 60 giây / 5 thư mỗi ngày. */
export const VERIFY_TOKEN_HOURS = 24;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const appBase = () => (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Băm giả: đăng nhập bằng email không tồn tại cũng chạy bcrypt, thời gian phản hồi không lộ email nào có tài khoản (QD-93, S-6). */
let dummyHashPromise: Promise<string> | null = null;
const dummyHash = () => (dummyHashPromise ??= hashPassword(randomBytes(16).toString('hex')));

/** Một thông báo duy nhất cho mọi lý do đăng nhập thất bại → không lộ tài khoản nào tồn tại / đang bị khoá tạm. */
export const LOGIN_FAILED_MESSAGE =
  'Email hoặc mật khẩu không chính xác, hoặc tài khoản đang tạm khoá do nhập sai nhiều lần (thử lại sau 15 phút).';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mail: MailService,
    private readonly twoFactor: TwoFactorService,
    @Optional() @Inject(GOOGLE_VERIFIER) private readonly google: GoogleVerifier | null = null,
  ) {}

  /** Vé tạm 5 phút cho bước nhập mã hai lớp (QD-97): ký bằng khoá con riêng nên KHÔNG dùng được làm token đăng nhập. */
  private twoFactorTicket(user: { id: string; tokenVersion: number }): string {
    return this.jwtService.sign({ sub: user.id, tv: user.tokenVersion, purpose: '2fa' }, { secret: derivedKey('2fa-ticket').toString('hex'), expiresIn: '5m' });
  }

  /**
   * Sai mật khẩu hoặc sai mã hai lớp: đếm, đủ MAX_FAILED_LOGINS lần thì khoá tạm LOCKOUT_MINUTES phút.
   * Tăng bộ đếm ngay trong CSDL (increment) để nhiều yêu cầu sai gửi cùng lúc vẫn bị đếm đủ, không lách được giới hạn.
   */
  private async registerFailedLogin(user: { id: string }) {
    const { failedLoginCount } = await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: { increment: 1 } },
      select: { failedLoginCount: true },
    });
    if (failedLoginCount >= MAX_FAILED_LOGINS) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount: 0, lockoutUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60000) },
      });
    }
  }

  /** Thông tin tài khoản trả cho giao diện (không bao giờ có mật khẩu, token). */
  private toSafeUser(
    user: Pick<User, 'id' | 'email' | 'fullName' | 'avatarUrl' | 'role' | 'createdAt' | 'emailVerifiedAt' | 'passwordHash' | 'googleId' | 'totpEnabledAt'>,
  ) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      createdAt: user.createdAt,
      emailVerified: user.emailVerifiedAt !== null,
      hasPassword: user.passwordHash !== null,
      googleLinked: user.googleId !== null,
      twoFactorEnabled: user.totpEnabledAt !== null,
    };
  }

  async register(dto: RegisterDto) {
    const problem = passwordProblem(dto.password, dto.email);
    if (problem) throw new BadRequestException(problem);

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictException('Email này đã được đăng ký trong hệ thống');
    }

    const passwordHash = await hashPassword(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase().trim(),
        passwordHash,
        fullName: dto.fullName.trim(),
        // Không gọi dịch vụ ảnh bên ngoài (plan/11 A8): chưa có ảnh thì giao diện hiện chữ cái đầu
        avatarUrl: dto.avatarUrl || null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    // Mỗi người có sẵn một Không gian trắng «Không gian của tôi» (plan/14 §3.10)
    await ensureDefaultSpace(this.prisma, user.id);

    // Xác thực email «mềm» (QD-94): gửi thư có liên kết, chưa xác thực vẫn dùng app ngay
    await this.sendVerification({ id: user.id, email: user.email, fullName: dto.fullName.trim() });

    const accessToken = this.generateToken({ id: user.id, email: user.email, tokenVersion: 0 });

    return {
      message: 'Đăng ký tài khoản thành công',
      user: { ...user, emailVerified: false, hasPassword: true, googleLinked: false, twoFactorEnabled: false },
      accessToken,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    // Luôn chạy bcrypt (băm giả khi email không tồn tại) để mọi nhánh thất bại tốn thời gian như nhau (QD-93, S-6)
    const isMatch = await bcrypt.compare(dto.password, user?.passwordHash ?? (await dummyHash()));
    if (!user) {
      throw new UnauthorizedException(LOGIN_FAILED_MESSAGE);
    }

    // Đang trong thời gian khoá tạm: từ chối kể cả khi mật khẩu đúng (không cho dò tiếp)
    if (user.lockoutUntil && user.lockoutUntil.getTime() > Date.now()) {
      throw new UnauthorizedException(LOGIN_FAILED_MESSAGE);
    }

    if (!isMatch) {
      await this.registerFailedLogin(user);
      throw new UnauthorizedException(LOGIN_FAILED_MESSAGE);
    }

    // Chỉ báo khoá (do Admin) sau khi đã xác thực đúng mật khẩu (tránh lộ trạng thái tài khoản)
    if (user.lockedAt) {
      throw new UnauthorizedException('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
    }

    // Bật xác thực hai lớp: chưa cấp token, chỉ trả vé tạm để nhập mã (QD-97)
    if (user.totpEnabledAt) {
      return { message: 'Nhập mã xác thực hai lớp', twoFactorRequired: true, ticket: this.twoFactorTicket(user) };
    }

    // Cập nhật thời điểm đăng nhập gần nhất
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginCount: 0, lockoutUntil: null },
    });

    const safeUser = this.toSafeUser(user);

    const accessToken = this.generateToken({ id: safeUser.id, email: safeUser.email, tokenVersion: user.tokenVersion });

    return {
      message: 'Đăng nhập thành công',
      user: safeUser,
      accessToken,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
        emailVerifiedAt: true,
        passwordHash: true,
        googleId: true,
        totpEnabledAt: true,
        _count: {
          select: {
            spaces: true,
            objects: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin người dùng');
    }

    return { ...this.toSafeUser(user), _count: user._count };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.getProfile(userId);

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined && { fullName: dto.fullName.trim() }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl.trim() || null }),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
        emailVerifiedAt: true,
        passwordHash: true,
        googleId: true,
        totpEnabledAt: true,
      },
    });

    return this.toSafeUser(updated);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy tài khoản');
    }
    // Tài khoản chỉ đăng nhập bằng Google chưa có mật khẩu: đặt mật khẩu qua thư «Quên mật khẩu» (chứng minh giữ hộp thư)
    if (!user.passwordHash) {
      throw new BadRequestException('Tài khoản đăng nhập bằng Google chưa có mật khẩu. Hãy dùng «Quên mật khẩu» để đặt mật khẩu qua email.');
    }

    const isMatch = await bcrypt.compare(dto.oldPassword, user.passwordHash);
    if (!isMatch) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác');
    }

    const problem = passwordProblem(dto.newPassword, user.email);
    if (problem) throw new BadRequestException(problem);

    const passwordHash = await hashPassword(dto.newPassword);

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
      select: { id: true, email: true, fullName: true, tokenVersion: true },
    });

    await this.notifyPasswordChanged(updated);
    const accessToken = this.generateToken(updated);

    return { message: 'Đổi mật khẩu thành công', accessToken };
  }

  /**
   * Quên mật khẩu: luôn trả cùng một thông báo dù email có tồn tại hay không (không lộ tài khoản).
   * Mỗi lần yêu cầu mới sẽ vô hiệu hoá các liên kết cũ chưa dùng. Thư gửi nền và có giới hạn theo tài khoản (QD-93, S-7).
   */
  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (user && !user.lockedAt && (await this.canSendReset(user.id))) {
      const token = randomBytes(32).toString('hex');
      await this.prisma.$transaction([
        this.prisma.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
        this.prisma.passwordReset.create({
          data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60000) },
        }),
      ]);
      const base = appBase();
      // Gửi nền: phản hồi không chờ máy chủ thư, nên thời gian trả lời (và lỗi SMTP) không lộ email có thật
      void this.mail
        .send({
          to: user.email,
          subject: `Đặt lại mật khẩu ${APP_NAME}`,
          text:
            `Xin chào ${user.fullName},\n\n` +
            `Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu. Mở liên kết sau trong ${RESET_TOKEN_MINUTES} phút:\n` +
            `${base}/reset-password?token=${token}\n\n` +
            `Nếu không phải bạn yêu cầu, hãy bỏ qua thư này — mật khẩu của bạn không bị thay đổi.`,
        })
        .catch((e) => this.logger.warn(`Không gửi được thư đặt lại mật khẩu: ${e instanceof Error ? e.message : String(e)}`));
    }
    return { message: FORGOT_PASSWORD_MESSAGE };
  }

  /**
   * Chống dùng «Quên mật khẩu» để làm phiền hộp thư người khác (QD-93, S-7): mỗi tài khoản hai thư cách nhau
   * ít nhất RESET_COOLDOWN_SECONDS giây và tối đa RESET_MAX_PER_DAY thư trong 24 giờ. Vượt thì im lặng bỏ qua
   * (vẫn trả cùng thông báo, không lộ gì).
   */
  private async canSendReset(userId: string): Promise<boolean> {
    const recent = await this.prisma.passwordReset.findMany({
      where: { userId, createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
      select: { createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: RESET_MAX_PER_DAY,
    });
    return linkMailAllowed(recent);
  }

  // ---------- Xác thực email «mềm» (QD-31, QD-94) ----------

  /**
   * Gửi thư xác thực: huỷ liên kết cũ chưa dùng, tạo liên kết mới hạn VERIFY_TOKEN_HOURS giờ, gửi thư nền.
   * Trả false (không gửi) khi chưa qua khoảng chờ 60 giây hoặc đã đủ 5 thư trong 24 giờ.
   */
  private async sendVerification(user: { id: string; email: string; fullName: string }): Promise<boolean> {
    const recent = await this.prisma.emailVerification.findMany({
      where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
      select: { createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: RESET_MAX_PER_DAY,
    });
    if (!linkMailAllowed(recent)) return false;

    const token = randomBytes(32).toString('hex');
    await this.prisma.$transaction([
      this.prisma.emailVerification.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
      this.prisma.emailVerification.create({
        data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + VERIFY_TOKEN_HOURS * 3600 * 1000) },
      }),
    ]);
    void this.mail
      .send({
        to: user.email,
        subject: `Xác thực email ${APP_NAME}`,
        text:
          `Xin chào ${user.fullName},\n\n` +
          `Hãy mở liên kết sau trong ${VERIFY_TOKEN_HOURS} giờ để xác thực địa chỉ email của bạn:\n` +
          `${appBase()}/verify-email?token=${token}\n\n` +
          `Xác thực xong, bạn mới nhận được thư nhắc việc và thư tổng kết tuần qua email.\n` +
          `Nếu không phải bạn đăng ký, hãy bỏ qua thư này.`,
      })
      .catch((e) => this.logger.warn(`Không gửi được thư xác thực: ${e instanceof Error ? e.message : String(e)}`));
    return true;
  }

  /** Mở liên kết trong thư: dùng được một lần, còn hạn; không cần đang đăng nhập (có thể mở trên máy khác). */
  async verifyEmail(token: string) {
    const record = await this.prisma.emailVerification.findUnique({
      where: { tokenHash: hashToken(token) },
      select: { userId: true, usedAt: true, expiresAt: true, user: { select: { email: true } } },
    });
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Liên kết xác thực không hợp lệ hoặc đã hết hạn');
    }
    await this.prisma.$transaction([
      this.prisma.user.updateMany({ where: { id: record.userId, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } }),
      this.prisma.emailVerification.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: new Date() } }),
    ]);
    return { message: 'Đã xác thực email', email: record.user.email };
  }

  /** Gửi lại thư xác thực cho chính người đang đăng nhập. */
  async resendVerification(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, fullName: true, emailVerifiedAt: true },
    });
    if (!user) throw new UnauthorizedException('Không tìm thấy tài khoản');
    if (user.emailVerifiedAt) return { message: 'Email đã được xác thực', alreadyVerified: true };
    if (!(await this.sendVerification(user))) {
      throw new HttpException('Vừa gửi thư xác thực, hãy đợi 1 phút rồi thử lại (tối đa 5 thư mỗi ngày)', HttpStatus.TOO_MANY_REQUESTS);
    }
    return { message: `Đã gửi thư xác thực tới ${user.email}`, alreadyVerified: false };
  }

  /** Đặt mật khẩu mới bằng token: dùng được một lần, còn hạn; thành công thì huỷ mọi liên kết còn lại và thu hồi mọi phiên. */
  async resetPassword(token: string, newPassword: string) {
    const record = await this.prisma.passwordReset.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { select: { id: true, email: true, fullName: true } } },
    });
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn');
    }

    const problem = passwordProblem(newPassword, record.user.email);
    if (problem) throw new BadRequestException(problem);

    const passwordHash = await hashPassword(newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        // Đặt lại cả bộ đếm đăng nhập sai và khoá tạm; tăng tokenVersion để đăng xuất mọi thiết bị
        data: { passwordHash, failedLoginCount: 0, lockoutUntil: null, tokenVersion: { increment: 1 } },
      }),
      this.prisma.passwordReset.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: new Date() } }),
      // Liên kết đặt lại cũng gửi tới hộp thư đó, nên đặt lại thành công thì coi như đã xác thực email (QD-31)
      this.prisma.user.updateMany({ where: { id: record.userId, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } }),
    ]);
    await this.notifyPasswordChanged(record.user);
    return { message: 'Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.' };
  }

  // ---------- Đăng nhập bằng Google (QD-95) ----------

  /** Cách đăng nhập đang bật (Client ID của Google là thông tin công khai, giao diện cần để hiện nút). */
  providers() {
    return { google: this.google ? { clientId: this.google.clientId } : null };
  }

  /**
   * Đăng nhập (hoặc đăng ký) bằng ID token Google. Luật nối tài khoản:
   * 1. Đã nối `googleId` → đăng nhập.
   * 2. Email trùng tài khoản có sẵn → nối (Google đã xác thực email). Nếu tài khoản đó CHƯA xác thực email mà có mật khẩu,
   *    mật khẩu có thể do người khác đặt trước để chờ chiếm tài khoản → huỷ mật khẩu, đăng xuất mọi phiên, báo qua thư.
   * 3. Chưa có → tạo tài khoản mới không mật khẩu, email đã xác thực, kèm Không gian mặc định.
   */
  async loginWithGoogle(credential: string) {
    if (!this.google) throw new ServiceUnavailableException('Chưa bật đăng nhập bằng Google');
    let id: GoogleIdentity;
    try {
      id = await this.google.verify(credential);
    } catch {
      throw new UnauthorizedException('Đăng nhập Google không hợp lệ hoặc đã hết hạn, hãy thử lại');
    }
    if (!id.emailVerified) throw new UnauthorizedException('Email của tài khoản Google này chưa được Google xác thực');
    const email = id.email.toLowerCase().trim();

    let user = await this.prisma.user.findUnique({ where: { googleId: id.sub } });
    let created = false;
    if (!user) {
      const byEmail = await this.prisma.user.findUnique({ where: { email } });
      if (byEmail) {
        if (byEmail.lockedAt) throw new UnauthorizedException('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
        if (byEmail.googleId && byEmail.googleId !== id.sub) {
          throw new ConflictException('Email này đã liên kết với một tài khoản Google khác');
        }
        const preHijack = byEmail.emailVerifiedAt === null && byEmail.passwordHash !== null;
        user = await this.prisma.user.update({
          where: { id: byEmail.id },
          data: {
            googleId: id.sub,
            emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date(),
            ...(preHijack && { passwordHash: null, tokenVersion: { increment: 1 }, failedLoginCount: 0, lockoutUntil: null }),
          },
        });
        if (preHijack) this.notifyPasswordRevokedByGoogle(user);
      } else {
        user = await this.prisma.user.create({
          data: {
            email,
            fullName: (id.name?.trim() || email.split('@')[0]).slice(0, 100),
            avatarUrl: id.picture && id.picture.length <= 500 && id.picture.startsWith('https://') && isSafeHttpUrl(id.picture) ? id.picture : null,
            passwordHash: null,
            googleId: id.sub,
            emailVerifiedAt: new Date(),
          },
        });
        await ensureDefaultSpace(this.prisma, user.id);
        created = true;
      }
    }
    if (user.lockedAt) throw new UnauthorizedException('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');

    // Bật xác thực hai lớp: Google chỉ thay cho mật khẩu, vẫn phải nhập mã (QD-97)
    if (user.totpEnabledAt) {
      return { message: 'Nhập mã xác thực hai lớp', created, twoFactorRequired: true, ticket: this.twoFactorTicket(user) };
    }

    user = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginCount: 0, lockoutUntil: null },
    });
    return {
      message: created ? 'Đã tạo tài khoản bằng Google' : 'Đăng nhập thành công',
      created,
      user: this.toSafeUser(user),
      accessToken: this.generateToken({ id: user.id, email: user.email, tokenVersion: user.tokenVersion }),
    };
  }

  private notifyPasswordRevokedByGoogle(user: { email: string; fullName: string }) {
    void this.mail
      .send({
        to: user.email,
        subject: `Tài khoản ${APP_NAME} đã được nối với Google`,
        text:
          `Xin chào ${user.fullName},\n\n` +
          `Email này đã có một tài khoản ${APP_NAME} tạo bằng mật khẩu nhưng chưa từng được xác thực. ` +
          `Vì không rõ ai đã đặt mật khẩu đó, mật khẩu cũ đã bị huỷ và mọi phiên đăng nhập cũ đã bị đăng xuất.\n\n` +
          `Từ giờ bạn đăng nhập bằng Google, hoặc dùng «Quên mật khẩu» để đặt mật khẩu mới.`,
      })
      .catch((e) => this.logger.warn(`Không gửi được thư nối Google: ${e instanceof Error ? e.message : String(e)}`));
  }

  // ---------- Xác thực hai lớp khi đăng nhập (QD-97) ----------

  /** Bước hai: vé tạm (5 phút) + mã 6 số hoặc mã khôi phục. Sai mã cũng tính vào lần sai, đủ 5 lần thì khoá tạm. */
  async completeTwoFactor(ticket: string, code: string) {
    const expired = 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại';
    let payload: { sub?: string; tv?: number; purpose?: string };
    try {
      payload = this.jwtService.verify(ticket, { secret: derivedKey('2fa-ticket').toString('hex'), algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedException(expired);
    }
    if (payload.purpose !== '2fa' || !payload.sub) throw new UnauthorizedException(expired);
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.tokenVersion !== payload.tv || !user.totpEnabledAt) throw new UnauthorizedException(expired);
    if (user.lockedAt) throw new UnauthorizedException('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
    if (user.lockoutUntil && user.lockoutUntil.getTime() > Date.now()) {
      throw new UnauthorizedException('Nhập sai nhiều lần, tài khoản đang tạm khoá. Thử lại sau 15 phút.');
    }
    if (!(await this.twoFactor.consumeCode(user.id, code))) {
      await this.registerFailedLogin(user);
      throw new UnauthorizedException('Mã xác thực không đúng hoặc đã dùng. Hãy nhập mã mới nhất trong ứng dụng xác thực.');
    }
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginCount: 0, lockoutUntil: null },
    });
    return {
      message: 'Đăng nhập thành công',
      user: this.toSafeUser(updated),
      accessToken: this.generateToken({ id: updated.id, email: updated.email, tokenVersion: updated.tokenVersion }),
    };
  }

  /** Đăng xuất khỏi mọi thiết bị: tăng tokenVersion khiến mọi token cũ bị JwtStrategy từ chối (QD-32). */
  async logoutAll(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });
    return { message: 'Đã đăng xuất khỏi mọi thiết bị' };
  }

  private async notifyPasswordChanged(user: { email: string; fullName: string }) {
    try {
      await this.mail.send({
        to: user.email,
        subject: `Mật khẩu ${APP_NAME} vừa được đổi`,
        text:
          `Xin chào ${user.fullName},\n\n` +
          `Mật khẩu tài khoản ${APP_NAME} của bạn vừa được đổi lúc ${formatVnTime(new Date())} (giờ Việt Nam).\n` +
          `Mọi phiên đăng nhập khác đã được đăng xuất.\n\n` +
          `Nếu không phải bạn, hãy dùng Quên mật khẩu ngay.`,
      });
    } catch {
      // Bỏ qua lỗi gửi email để không làm hỏng yêu cầu đã đổi mật khẩu thành công
    }
  }

  private generateToken(user: { id: string; email: string; tokenVersion: number }): string {
    const payload = { sub: user.id, email: user.email, tv: user.tokenVersion };
    return this.jwtService.sign(payload);
  }
}
