import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { Resend } from 'resend';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import { GoogleAuthService } from './google-auth.service';
import { EnvironmentVariables } from '../config/environment';

@Module({
  imports: [
    ConfigModule,
    JwtModule.register({}),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 5,
      },
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: Resend,
      useFactory: (
        configService: ConfigService<EnvironmentVariables, true>,
      ) => new Resend(configService.get('RESEND_API_KEY', { infer: true })),
      inject: [ConfigService],
    },
    EmailService,
    PasswordService,
    SessionService,
    TokenService,
    GoogleAuthService,
    JwtAuthGuard,
  ],
  exports: [JwtAuthGuard, TokenService],
})
export class AuthModule {}
