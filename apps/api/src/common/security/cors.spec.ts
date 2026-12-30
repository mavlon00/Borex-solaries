import { describe, expect, it } from 'vitest';

import { credentialedCorsOptions } from './cors';

describe('credentialed CORS configuration', () => {
  it('allows credentials only from the configured exact frontend origin', () => {
    expect(
      credentialedCorsOptions(['https://app.borexsolaris.com']),
    ).toEqual({
      origin: ['https://app.borexsolaris.com'],
      credentials: true,
    });
  });
});
