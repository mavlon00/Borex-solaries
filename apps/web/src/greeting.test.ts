import { describe, expect, it } from 'vitest';

import { getGreetingForDate } from './greeting';

describe('local-time greeting', () => {
  it.each([
    [4, 'Good night'],
    [11, 'Good morning'],
    [16, 'Good afternoon'],
    [20, 'Good evening'],
    [23, 'Good night'],
  ])('uses the device local hour %i', (hour, expected) => {
    const date = new Date(2026, 0, 1, hour, 0, 0);
    expect(getGreetingForDate(date)).toBe(expected);
  });
});
