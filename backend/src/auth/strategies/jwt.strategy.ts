import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { requireJwtSecret } from '../jwt-secret';

export interface JwtPayload {
  sub: string;
  email: string;
  tv?: number;
  /** Thời điểm cấp token (giây), dùng để đòi «vừa đăng nhập» khi xoá tài khoản không mật khẩu (QD-95) */
  iat?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const secret = requireJwtSecret(configService.get<string>('JWT_SECRET'));
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      // Chỉ nhận đúng thuật toán đang ký (A-3, QD-98): không để token đổi «alg» được chấp nhận
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        lockedAt: true,
        tokenVersion: true,
        createdAt: true,
        totpEnabledAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Người dùng không tồn tại hoặc phiên đăng nhập đã hết hạn');
    }

    if (user.lockedAt) {
      throw new UnauthorizedException('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
    }

    // Token cũ chưa có trường tv tính là 0 để không đăng xuất hàng loạt khi nâng cấp (QD-32)
    if ((payload.tv ?? 0) !== user.tokenVersion) {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.');
    }

    const { tokenVersion: _tv, totpEnabledAt, ...safe } = user;
    return { ...safe, twoFactorEnabled: totpEnabledAt !== null, tokenIssuedAt: payload.iat };
  }
}
