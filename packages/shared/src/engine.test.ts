import { describe, expect, it } from 'vitest';
import {
  calculateBatteryRequirements,
  calculateHighestSingleApplianceSurge,
  calculateInverterRequirements,
  calculateLoadSummary,
  calculateRequiredPvCapacity,
  METHODOLOGY_VERSION,
  validateAppliance,
  validateBatteryDischargeCompatibility,
  type ApplianceInput,
} from './index.js';

const appliance = (
  overrides: Partial<ApplianceInput> = {},
): ApplianceInput => ({
  id: 'tv',
  name: 'Television',
  quantity: 1,
  unitWatts: 120,
  daytimeHours: 5,
  nighttimeHours: 0,
  powerFactor: 1,
  startingMultiplier: 1,
  includedInScenario: true,
  ...overrides,
});

describe('load calculations', () => {
  it('calculates the documented 665 W connected-load example', () => {
    const result = calculateLoadSummary([
      appliance({ id: 'bulbs', name: 'LED bulbs', quantity: 10, unitWatts: 12, daytimeHours: 5 }),
      appliance({ id: 'fans', name: 'Fans', quantity: 3, unitWatts: 75, daytimeHours: 5 }),
      appliance({ id: 'tv', name: 'Television', quantity: 1, unitWatts: 120, daytimeHours: 5 }),
      appliance({ id: 'fridge', name: 'Refrigerator', quantity: 1, unitWatts: 200, daytimeHours: 5 }),
    ]);
    expect(result.connectedLoadW).toBe(665);
  });

  it('calculates 120 W television for 5 hours as 0.6 kWh', () => {
    const result = calculateLoadSummary([appliance()]);
    expect(result.dailyEnergyKwh).toBeCloseTo(0.6, 10);
  });

  it('does not double-count separate day and night energy', () => {
    const result = calculateLoadSummary([
      appliance({ quantity: 2, unitWatts: 100, daytimeHours: 3, nighttimeHours: 2 }),
    ]);
    expect(result.daytimeEnergyKwh).toBeCloseTo(0.6, 10);
    expect(result.nighttimeEnergyKwh).toBeCloseTo(0.4, 10);
    expect(result.dailyEnergyKwh).toBeCloseTo(1.0, 10);
  });

  it('supports explicit operating scenarios without assuming every appliance is simultaneous', () => {
    const result = calculateLoadSummary([
      appliance({ id: 'a', unitWatts: 100, quantity: 1, includedInScenario: true }),
      appliance({ id: 'b', unitWatts: 900, quantity: 1, includedInScenario: false }),
    ]);
    expect(result.connectedLoadW).toBe(1000);
    expect(result.simultaneousLoadW).toBe(100);
  });

  it('supports documented demand factors', () => {
    const result = calculateLoadSummary([
      appliance({ includedInScenario: undefined, demandFactor: 0.5 }),
    ]);
    expect(result.simultaneousLoadW).toBe(60);
  });
});

describe('surge and inverter calculations', () => {
  it('evaluates the highest realistic startup scenario', () => {
    const result = calculateHighestSingleApplianceSurge([
      appliance({ id: 'fridge', unitWatts: 200, startingMultiplier: 3, includedInScenario: true }),
      appliance({ id: 'tv', unitWatts: 120, startingMultiplier: 1, includedInScenario: true }),
    ]);
    expect(result.requiredSurgePowerW).toBe(720);
  });

  it('calculates continuous real and apparent power requirements', () => {
    const result = calculateInverterRequirements(
      [appliance({ unitWatts: 2000, powerFactor: 0.8 })],
      { outputDeratingFactor: 0.8 },
      3000,
    );
    expect(result.minimumContinuousRealPowerW).toBeCloseTo(2500, 10);
    expect(result.minimumContinuousApparentPowerVA).toBeCloseTo(3125, 10);
    expect(result.requiredSurgePowerW).toBe(3000);
  });
});

describe('battery calculations', () => {
  it('calculates nominal and usable capacity for an explicitly parameterized lithium setup', () => {
    const result = calculateBatteryRequirements(5, 1000, {
      inverterEfficiency: 0.9,
      depthOfDischarge: 0.8,
      dischargeEfficiency: 0.95,
      nominalVoltageV: 48,
      maxContinuousDischargeCurrentA: 100,
    });
    expect(result.nominalCapacityKwh).toBeCloseTo(5 / (0.9 * 0.8 * 0.95), 10);
    expect(result.usableCapacityKwh).toBeCloseTo(result.nominalCapacityKwh * 0.8, 10);
    expect(result.estimatedBackupHours).toBeCloseTo(
      result.usableCapacityKwh * 0.95 * 0.9,
      10,
    );
  });

  it('reports maximum continuous discharge power for BMS validation', () => {
    const result = calculateBatteryRequirements(5, 1000, {
      inverterEfficiency: 0.9,
      depthOfDischarge: 0.8,
      dischargeEfficiency: 0.95,
      nominalVoltageV: 48,
      maxContinuousDischargeCurrentA: 100,
    });
    expect(result.maximumContinuousDischargePowerW).toBe(4800);
  });

  it('rejects a battery configuration with insufficient continuous discharge power', () => {
    const battery = calculateBatteryRequirements(5, 1000, {
      inverterEfficiency: 0.9,
      depthOfDischarge: 0.8,
      dischargeEfficiency: 0.95,
      nominalVoltageV: 48,
      maxContinuousDischargeCurrentA: 100,
    });
    expect(validateBatteryDischargeCompatibility(battery, 5000)).toEqual({
      isCompatible: false,
      issue: 'Battery maximum continuous discharge power is below the inverter DC power requirement',
    });
  });
});

describe('solar calculations', () => {
  it('calculates PV capacity using the location-yield method', () => {
    const result = calculateRequiredPvCapacity(3, 2, {
      resource: { type: 'yield', dailyYieldKwhPerKwp: 4 },
      batteryRoundTripEfficiency: 0.9,
      panelWattageW: 550,
    });
    expect(result.requiredPvEnergyKwh).toBeCloseTo(3 + 2 / 0.9, 10);
    expect(result.requiredCapacityKwp).toBeCloseTo((3 + 2 / 0.9) / 4, 10);
    expect(result.panelCount).toBe(3);
    expect(result.installedCapacityKwp).toBeCloseTo(1.65, 10);
  });

  it('calculates PV generation using explicit PSH and performance ratio', () => {
    const result = calculateRequiredPvCapacity(3, 2, {
      resource: { type: 'psh', peakSunHours: 5, performanceRatio: 0.8 },
      batteryRoundTripEfficiency: 0.9,
      panelWattageW: 550,
    });
    expect(result.requiredCapacityKwp).toBeCloseTo((3 + 2 / 0.9) / 4, 10);
    expect(result.estimatedDailyGenerationKwh).toBeCloseTo(result.installedCapacityKwp * 4, 10);
  });

  it('rounds required panel count upward', () => {
    const result = calculateRequiredPvCapacity(5, 0, {
      resource: { type: 'yield', dailyYieldKwhPerKwp: 5 },
      batteryRoundTripEfficiency: 0.9,
      panelWattageW: 550,
    });
    expect(result.requiredCapacityKwp).toBe(1);
    expect(result.panelCount).toBe(2);
  });
});

describe('input validation and methodology version', () => {
  it('rejects invalid quantity', () => {
    expect(validateAppliance(appliance({ quantity: 0 }))[0].field).toBe('quantity');
  });

  it('rejects usage beyond 24 hours', () => {
    expect(validateAppliance(appliance({ daytimeHours: 20, nighttimeHours: 5 }))[
      0
    ].field).toBe('usageHours');
  });

  it('rejects invalid power factor', () => {
    expect(validateAppliance(appliance({ powerFactor: 1.2 }))[0].field).toBe('powerFactor');
  });

  it('preserves the methodology version', () => {
    expect(METHODOLOGY_VERSION).toBe('1.0.0');
  });
});
