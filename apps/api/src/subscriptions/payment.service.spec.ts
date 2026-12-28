import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { verifyPaystackSignature } from './payment.service';

describe('Paystack webhook signatures', () => {
  it('accepts the official hexadecimal HMAC signature', () => {
    const rawBody = Buffer.from(
      JSON.stringify({
        event: 'charge.success',
        data: { reference: 'Borex-test', status: 'success', amount: 500000, currency: 'NGN' },
      }),
    );
    const secret = 'test-paystack-secret';
    const signature = createHmac('sha512', secret)
      .update(rawBody)
      .digest('hex');

    expect(verifyPaystackSignature(rawBody, secret, signature)).toBe(true);
  });

  it('rejects modified payloads and missing signatures', () => {
    const rawBody = Buffer.from('{"event":"charge.success"}');
    const signature = createHmac('sha512', 'test-paystack-secret')
      .update(Buffer.from('{"event":"charge.failed"}'))
      .digest('hex');

    expect(
      verifyPaystackSignature(rawBody, 'test-paystack-secret', signature),
    ).toBe(false);
    expect(
      verifyPaystackSignature(rawBody, 'test-paystack-secret', undefined),
    ).toBe(false);
  });
});
