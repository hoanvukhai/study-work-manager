import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { requireJwtSecret } from './jwt-secret';
import { createGoogleVerifierFromEnv, GOOGLE_VERIFIER } from './google-verifier';
import { TwoFactorService } from './two-factor.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const secret = requireJwtSecret(configService.get<string>('JWT_SECRET'));
        return {
          secret,
          signOptions: {
            algorithm: 'HS256',
            expiresIn: configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '7d',
          },
          verifyOptions: { algorithms: ['HS256'] },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, TwoFactorService, JwtStrategy, JwtAuthGuard, { provide: GOOGLE_VERIFIER, useFactory: createGoogleVerifierFromEnv }],
  exports: [AuthService, JwtAuthGuard, PassportModule],
})
export class AuthModule {}
