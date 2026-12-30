import { describe, expect, it } from 'vitest';

import {
  estimateBatteryEnergy,
  estimateInverterSurge,
  estimatePvEnergy,
} from './calculations';

describe('solar tool calculations', () => {
  it('estimates PV energy from capacity, peak sun hours, and explicit system losses', () => {
    expect(estimatePvEnergy(5, 5, 0.2)).toEqual({
      nominalKwh: 25,
      estimatedKwh: 20,
    });
    expect(() => estimatePvEnergy(0, 5, 0.2)).toThrow(RangeError);
    expect(() => estimatePvEnergy(5, 5, 1)).toThrow(RangeError);
  });

  it('separates nominal battery energy from estimated usable energy', () => {
    const battery = estimateBatteryEnergy(48, 100, 0.8, 0.95);
    expect(battery.nominalKwh).toBe(4.8);
    expect(battery.usableKwh).toBeCloseTo(3.648, 12);
    expect(() => estimateBatteryEnergy(48, 100, 0, 0.95)).toThrow(RangeError);
  });

  it('compares running and manufacturer-specified starting demand separately', () => {
    expect(estimateInverterSurge(900, 2200, 500, 1500, 3000)).toEqual({
      runningWatts: 1400,
      startingWatts: 2700,
      runningLoadFits: true,
      startingLoadFits: true,
    });
    expect(estimateInverterSurge(900, 3500, 500, 1500, 3000)).toMatchObject({
      runningLoadFits: true,
      startingLoadFits: false,
    });
    expect(() => estimateInverterSurge(-1, 100, 0, 1500, 3000)).toThrow(
      RangeError,
    );
  });
});
