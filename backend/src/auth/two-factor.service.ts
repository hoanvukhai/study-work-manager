import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { APP_NAME } from '../common/brand';
import { generateTotpSecret, otpauthUri, verifyTotp } from './totp';
import { openSecret, sealSecret } from './secret-box';
import { generateRecoveryCodes, hashRecoveryCode, looksLikeRecoveryCode } from './recovery-codes';
import { assertReauth } from './reauth';

/**
 * Xác thực hai lớp bằng ứng dụng xác thực (TOTP) cho mọi tài khoản, khuyên dùng cho quản trị viên (QD-97).
 * Cài đặt: lấy khoá (mã QR) → nhập mã 6 số để bật → nhận 10 mã khôi phục (hiện một lần).
 */
@Injectable()
export class TwoFactorService {
  private readonly logger = new Logger(TwoFactorService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Giải mã khoá TOTP; null nếu không giải được (thường do đã đổi JWT_SECRET). Khi đó mã 6 số coi như sai nhưng
   * mã khôi phục vẫn dùng được (chỉ là bản băm), quản trị viên cũng đặt lại được bằng `create-admin --reset-2fa`.
   */
  private readSecret(sealed: string): string | null {
    try {
      return openSecret(sealed);
    } catch {
      this.logger.warn('Không giải mã được khoá xác thực hai lớp (JWT_SECRET đã đổi?)');
      return null;
    }
  }

  /** Tạo khoá mới (chưa bật). Gọi lại thì thay khoá đang cài dở. */
  async setup(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, totpEnabledAt: true } });
    if (!user) throw new UnauthorizedException('Không tìm thấy tài khoản');
    if (user.totpEnabledAt) throw new BadRequestException('Xác thực hai lớp đang bật');
    const secret = generateTotpSecret();
    await this.prisma.user.update({ where: { id: userId }, data: { totpSecretEnc: sealSecret(secret), totpLastStep: null } });
    return { secret, otpauthUri: otpauthUri(secret, user.email, APP_NAME) };
  }

  /** Bật sau khi nhập đúng một mã: chắc chắn ứng dụng xác thực đã lưu đúng khoá. Trả mã khôi phục (chỉ một lần). */
  async enable(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { totpSecretEnc: true, totpEnabledAt: true } });
    if (!user) throw new UnauthorizedException('Không tìm thấy tài khoản');
    if (user.totpEnabledAt) throw new BadRequestException('Xác thực hai lớp đang bật');
    if (!user.totpSecretEnc) throw new BadRequestException('Hãy bấm «Bật xác thực hai lớp» để lấy mã QR trước');
    const secret = this.readSecret(user.totpSecretEnc);
    if (!secret) throw new BadRequestException('Mã QR đã cũ, hãy bấm «Bật xác thực hai lớp» lại để lấy mã mới');
    const step = verifyTotp(secret, code);
    if (step === null) throw new BadRequestException('Mã không đúng. Kiểm tra giờ trên điện thoại rồi nhập mã mới nhất');
    const recoveryCodes = generateRecoveryCodes();
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpEnabledAt: new Date(), totpLastStep: step, totpRecoveryHashes: recoveryCodes.map(hashRecoveryCode) },
    });
    return { message: 'Đã bật xác thực hai lớp', recoveryCodes };
  }

  /**
   * Kiểm và «tiêu» một mã: mã 6 số (không dùng lại được mã của bước đã dùng) hoặc mã khôi phục (mỗi mã một lần).
   * Cập nhật có điều kiện để hai yêu cầu cùng lúc không dùng chung được một mã.
   */
  async consumeCode(userId: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { totpSecretEnc: true, totpEnabledAt: true, totpLastStep: true, totpRecoveryHashes: true },
    });
    if (!user?.totpEnabledAt || !user.totpSecretEnc) return false;
    const digits = code.replace(/\s/g, '');
    if (/^\d{6}$/.test(digits)) {
      const secret = this.readSecret(user.totpSecretEnc);
      const step = secret ? verifyTotp(secret, digits, { lastStep: user.totpLastStep }) : null;
      if (step === null) return false;
      const r = await this.prisma.user.updateMany({
        where: { id: userId, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] },
        data: { totpLastStep: step },
      });
      return r.count === 1;
    }
    if (!looksLikeRecoveryCode(code)) return false;
    const h = hashRecoveryCode(code);
    if (!user.totpRecoveryHashes.includes(h)) return false;
    // Gỡ đúng một mã ngay trong CSDL (array_remove): hai yêu cầu cùng lúc với hai mã khác nhau không ghi đè, «hồi sinh» mã của nhau
    const n = await this.prisma.$executeRaw`
      UPDATE "users" SET "totp_recovery_hashes" = array_remove("totp_recovery_hashes", ${h}::text)
      WHERE "id" = ${userId}::uuid AND ${h}::text = ANY("totp_recovery_hashes")`;
    return n === 1;
  }

  /** Tắt: xác nhận lại danh tính (mật khẩu, hoặc vừa đăng nhập nếu chỉ có Google) VÀ một mã hợp lệ. */
  async disable(userId: string, code: string, reauth: { password?: string; tokenIssuedAt?: number }) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true, totpEnabledAt: true } });
    if (!user) throw new UnauthorizedException('Không tìm thấy tài khoản');
    if (!user.totpEnabledAt) throw new BadRequestException('Xác thực hai lớp đang tắt');
    await assertReauth(user, reauth, 'tắt xác thực hai lớp');
    if (!(await this.consumeCode(userId, code))) throw new BadRequestException('Mã xác thực không đúng hoặc đã dùng');
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecretEnc: null, totpEnabledAt: null, totpLastStep: null, totpRecoveryHashes: [] },
    });
    return { message: 'Đã tắt xác thực hai lớp' };
  }
}
