import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

import { EnvironmentVariables } from '../config/environment';
import {
  passwordChangedEmail,
  passwordResetEmail,
  verificationEmail,
} from './email.templates';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly configService: ConfigService<EnvironmentVariables, true>,
    private readonly resend: Resend,
  ) {}

  isConfigured(): boolean {
    return Boolean(
      this.configService.get('RESEND_API_KEY', { infer: true }) &&
        this.configService.get('EMAIL_FROM', { infer: true }) &&
        this.configService.get('PASSWORD_RESET_URL', { infer: true }),
    );
  }

  async sendPasswordReset(
    email: string,
    resetUrl: string,
    idempotencyKey: string,
  ): Promise<void> {
    const from = this.configService.get('EMAIL_FROM', { infer: true });
    const content = passwordResetEmail(resetUrl);
    await this.send({
      event: 'password_reset',
      idempotencyKey,
      from,
      to: email,
      subject: 'Reset your Borex password',
      ...content,
    });
  }

  async sendVerification(
    email: string,
    name: string,
    verificationUrl: string,
    idempotencyKey: string,
  ): Promise<void> {
    const from = this.configService.get('EMAIL_FROM', { infer: true });
    const content = verificationEmail(name, verificationUrl);
    await this.send({
      event: 'email_verification',
      idempotencyKey,
      from,
      to: email,
      subject: 'Verify your Borex email address',
      ...content,
    });
  }

  async sendPasswordChanged(
    email: string,
    name: string,
    idempotencyKey: string,
  ): Promise<void> {
    const from = this.configService.get('EMAIL_FROM', { infer: true });
    const content = passwordChangedEmail(name);
    await this.send({
      event: 'password_changed',
      idempotencyKey,
      from,
      to: email,
      subject: 'Your Borex password was changed',
      ...content,
    });
  }

  private async send(message: {
    event: string;
    idempotencyKey: string;
    from: string;
    to: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<void> {
    let statusCode: number | undefined;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const result = await this.resend.emails.send(
          {
            from: message.from,
            to: message.to,
            subject: message.subject,
            html: message.html,
            text: message.text,
          },
          {
            idempotencyKey: message.idempotencyKey,
            signal: AbortSignal.timeout(8_000),
          },
        );
        if (!result.error) {
          return;
        }
        statusCode = result.error.statusCode ?? undefined;
        if (
          attempt === 0 &&
          (statusCode === 429 ||
            (statusCode !== undefined && statusCode >= 500))
        ) {
          await new Promise((resolve) => setTimeout(resolve, 200));
          continue;
        }
      } catch {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 200));
          continue;
        }
      }

      this.logger.error(
        JSON.stringify({
          event: 'email.delivery.failed',
          template: message.event,
          statusCode,
        }),
      );
      throw new ServiceUnavailableException('Email delivery failed');
    }
  }
}
