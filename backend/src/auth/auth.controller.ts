import { Throttle } from '@nestjs/throttler';
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password-reset.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { GoogleLoginDto } from './dto/google-login.dto';
import { TwoFactorCodeDto, TwoFactorDisableDto, TwoFactorLoginDto } from './dto/two-factor.dto';
import { TwoFactorService } from './two-factor.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

/** Giới hạn riêng cho các endpoint dễ bị dò mật khẩu / tạo tài khoản hàng loạt (số lần / phút / IP). */
const AUTH_LIMIT = Number(process.env.THROTTLE_AUTH_LIMIT ?? 10);

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly twoFactor: TwoFactorService,
  ) {}

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  /** Các cách đăng nhập đang bật (QD-95): giao diện đọc để hiện nút Google. */
  @Get('providers')
  providers() {
    return this.authService.providers();
  }

  /** Đăng nhập / đăng ký bằng Google: gửi ID token từ nút «Đăng nhập bằng Google» (QD-95). */
  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('google')
  async google(@Body() dto: GoogleLoginDto) {
    return this.authService.loginWithGoogle(dto.credential);
  }

  // ---------- Xác thực hai lớp (QD-97) ----------

  /** Bước hai của đăng nhập khi đã bật xác thực hai lớp. */
  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('2fa/login')
  async twoFactorLogin(@Body() dto: TwoFactorLoginDto) {
    return this.authService.completeTwoFactor(dto.ticket, dto.code);
  }

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('2fa/setup')
  async twoFactorSetup(@CurrentUser('id') userId: string) {
    return this.twoFactor.setup(userId);
  }

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('2fa/enable')
  async twoFactorEnable(@CurrentUser('id') userId: string, @Body() dto: TwoFactorCodeDto) {
    return this.twoFactor.enable(userId, dto.code);
  }

  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('2fa/disable')
  async twoFactorDisable(@CurrentUser() user: { id: string; tokenIssuedAt?: number }, @Body() dto: TwoFactorDisableDto) {
    return this.twoFactor.disable(user.id, dto.code, { password: dto.password, tokenIssuedAt: user.tokenIssuedAt });
  }

  /** Mở liên kết xác thực email (QD-94): không cần đăng nhập. */
  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  /** Gửi lại thư xác thực cho người đang đăng nhập (60 giây / thư, tối đa 5 thư / 24 giờ). */
  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('resend-verification')
  async resendVerification(@CurrentUser('id') userId: string) {
    return this.authService.resendVerification(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@CurrentUser('id') userId: string) {
    return this.authService.getProfile(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(userId, dto);
  }

  // Có token cũng không được thử mật khẩu hiện tại liên tục (QD-93, S-8)
  @Throttle({ default: { limit: AUTH_LIMIT, ttl: 60000 } })
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('change-password')
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post('logout-all')
  async logoutAll(@CurrentUser('id') userId: string) {
    return this.authService.logoutAll(userId);
  }
}
