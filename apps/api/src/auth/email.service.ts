import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { EnvironmentVariables } from '../config/environment';

@Injectable()
export class EmailService {
  constructor(
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  isConfigured(): boolean {
    return Boolean(
      this.configService.get('RESEND_API_KEY', { infer: true }) &&
        this.configService.get('EMAIL_FROM', { infer: true }) &&
        this.configService.get('PASSWORD_RESET_URL', { infer: true }),
    );
  }

  async sendPasswordReset(email: string, resetUrl: string): Promise<void> {
    const apiKey = this.configService.get('RESEND_API_KEY', { infer: true });
    const from = this.configService.get('EMAIL_FROM', { infer: true });
    if (!this.isConfigured() || !apiKey || !from) {
      throw new ServiceUnavailableException(
        'Password reset email service is unavailable',
      );
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Reset your Borex Solaris password',
        html: `<p>Reset your Borex Solaris password using this secure link:</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 30 minutes and can be used once.</p>`,
      }),
    });
    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Password reset email service is unavailable',
      );
    }
  }
}
