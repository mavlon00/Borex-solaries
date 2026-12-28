import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { EnvironmentVariables } from '../config/environment';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  iss: string;
  aud: string;
}

export interface AccessTokenUser {
  id: string;
  email: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  async signAccessToken(user: AccessTokenUser): Promise<string> {
    return this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
      },
      {
        secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
        expiresIn: this.configService.get('ACCESS_TOKEN_TTL_SECONDS', {
          infer: true,
        }),
        issuer: 'borex-solaris',
        audience: 'borex-solaris-api',
      },
    );
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    return this.jwtService.verifyAsync<AccessTokenPayload>(token, {
      secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
      issuer: 'borex-solaris',
      audience: 'borex-solaris-api',
    });
  }
}
