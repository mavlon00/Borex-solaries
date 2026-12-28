import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import { Resend } from 'resend';

import { EnvironmentVariables } from '../config/environment';
import { EmailService } from './email.service';
import {
  passwordChangedEmail,
  passwordResetEmail,
  verificationEmail,
} from './email.templates';

function createService(send: ReturnType<typeof vi.fn>) {
  const config = {
    get: vi.fn((key: string) => {
      const values: Record<string, string> = {
        RESEND_API_KEY: 'test-api-key',
        EMAIL_FROM: 'Borex <no-reply@example.com>',
        PASSWORD_RESET_URL: 'https://app.example.com',
      };
      return values[key];
    }),
  } as unknown as ConfigService<EnvironmentVariables, true>;
  const resend = { emails: { send } } as unknown as Resend;
  return new EmailService(config, resend);
}

describe('EmailService', () => {
  it('sends branded HTML and plain text with a stable idempotency key', async () => {
    const send = vi.fn(async () => ({ data: { id: 'email-id' }, error: null }));
    const service = createService(send);

    await service.sendPasswordReset(
      'user@example.com',
      'https://app.example.com/reset?token=secret-token',
      'reset-id',
    );

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'Borex <no-reply@example.com>',
        to: 'user@example.com',
        subject: 'Reset your Borex password',
        html: expect.stringContaining('BOREX'),
        text: expect.stringContaining('expires in 30 minutes'),
      }),
      expect.objectContaining({
        idempotencyKey: 'reset-id',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('retries transient provider responses with the same idempotency key', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { statusCode: 503, message: 'Temporary provider failure' },
      })
      .mockResolvedValueOnce({ data: { id: 'email-id' }, error: null });
    const service = createService(send);

    await service.sendVerification(
      'user@example.com',
      'A User',
      'https://app.example.com/?verifyEmailToken=token',
      'verification-id',
    );

    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]?.[1]).toEqual(expect.objectContaining({
      idempotencyKey: 'verification-id',
      signal: expect.any(AbortSignal),
    }));
    expect(send.mock.calls[1]?.[1]).toEqual(expect.objectContaining({
      idempotencyKey: 'verification-id',
      signal: expect.any(AbortSignal),
    }));
  });

  it('hides provider errors and sensitive response details', async () => {
    const logger = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const send = vi.fn(async () => ({
      data: null,
      error: {
        statusCode: 401,
        message: 'api-key-secret and recipient@example.com',
      },
    }));
    const service = createService(send);

    await expect(
      service.sendPasswordReset(
        'recipient@example.com',
        'https://app.example.com/?token=secret-token',
        'reset-id',
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(logger).toHaveBeenCalledWith(
      expect.not.stringContaining('api-key-secret'),
    );
    expect(logger).toHaveBeenCalledWith(
      expect.not.stringContaining('recipient@example.com'),
    );
    expect(logger).toHaveBeenCalledWith(
      expect.not.stringContaining('secret-token'),
    );
    logger.mockRestore();
  });
});

describe('authentication email templates', () => {
  it('escapes untrusted HTML and provides plain-text alternatives', () => {
    const verification = verificationEmail(
      '<script>alert(1)</script>',
      'https://app.example.com/?token=a&other=b',
    );
    const reset = passwordResetEmail('https://app.example.com/?token=reset');
    const changed = passwordChangedEmail('<b>Test User</b>');

    expect(verification.html).not.toContain('<script>');
    expect(verification.html).toContain('&lt;script&gt;');
    expect(verification.html).toContain('&amp;other=b');
    expect(verification.text).toContain('https://app.example.com/');
    expect(reset.html).toContain('Choose a new password');
    expect(reset.text).toContain('expires in 30 minutes');
    expect(changed.html).toContain('&lt;b&gt;Test User&lt;/b&gt;');
    expect(changed.text).toContain('All existing sessions have been signed out.');
  });
});
