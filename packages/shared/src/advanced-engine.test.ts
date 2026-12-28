import { describe, expect, it } from 'vitest';

import {
  calculateAdvancedEngineering,
  checkInverterBatteryCompatibility,
  checkPanelControllerCompatibility,
  type AdvancedEngineeringInput,
  type BatterySpecification,
  type InverterSpecification,
  type SolarControllerSpecification,
  type SolarPanelSpecification,
} from './index.js';

const source = {
  sourceName: 'Synthetic test source',
  documentRevision: 'test-1',
  limitations: 'Synthetic mathematical test only',
};

const input: AdvancedEngineeringInput = {
  appliances: [
    {
      id: 'load',
      name: 'Synthetic load',
      quantity: 1,
      unitWatts: 1000,
      daytimeHours: 3,
      nighttimeHours: 2,
      powerFactor: 0.9,
      startingMultiplier: 1,
      startingDurationSeconds: 1,
      includedInScenario: true,
    },
  ],
  assumptions: {
    backupDurationHours: 5,
    batteryNominalVoltageV: 48,
    inverterEfficiency: 0.9,
    outputDeratingFactor: 0.8,
    batteryDepthOfDischarge: 0.8,
    batteryDischargeEfficiency: 0.95,
    batteryChargingEfficiency: 0.9,
    pvSideEfficiency: 0.85,
    wiringEfficiency: 0.98,
  },
};

describe('advanced engineering calculations', () => {
  it('calculates independently known battery requirements', () => {
    const result = calculateAdvancedEngineering(input);
    expect(result.requirements.battery.nominalCapacityKwh).toBeCloseTo(
      5 / (0.9 * 0.8 * 0.95),
      10,
    );
    expect(result.requirements.battery.usableCapacityKwh).toBeCloseTo(
      5 / (0.9 * 0.95),
      10,
    );
    expect(result.requirements.battery.nominalCapacityAh).toBeCloseTo(
      (5 / (0.9 * 0.8 * 0.95)) * 1000 / 48,
      10,
    );
  });

  it('applies each PV factor exactly once at the explicit output boundary', () => {
    const result = calculateAdvancedEngineering({
      ...input,
      assumptions: {
        ...input.assumptions,
        batteryDischargeEfficiency: 0.9,
      },
      solarResource: {
        provider: 'synthetic',
        source,
        datasetVersion: 'test',
        retrievedAt: '2026-12-27T00:00:00.000Z',
        latitude: 6,
        longitude: 3,
        outputBoundary: 'panel-dc',
        dailyYieldKwhPerKwp: 4,
        includedLosses: [],
        excludedLosses: [],
      },
    });
    expect(result.requirements.pv.requiredPvEnergyKwh).toBeCloseTo(
      7.295099109602688,
      10,
    );
    expect(result.requirements.pv.requiredPvCapacityKwp).toBeCloseTo(
      1.823774777400672,
      10,
    );
  });

  it('does not apply a source-included inverter factor again', () => {
    const result = calculateAdvancedEngineering({
      ...input,
      assumptions: {
        ...input.assumptions,
        batteryDischargeEfficiency: 0.9,
      },
      solarResource: {
        provider: 'synthetic',
        source,
        datasetVersion: 'test',
        retrievedAt: '2026-12-27T00:00:00.000Z',
        latitude: 6,
        longitude: 3,
        outputBoundary: 'ac-after-inverter',
        dailyYieldKwhPerKwp: 4,
        includedLosses: ['inverter-efficiency'],
        excludedLosses: [],
      },
    });
    expect(result.requirements.pv.requiredPvEnergyKwh).toBeCloseTo(
      3 + 2 / (0.9 * 0.9),
      10,
    );
  });

  it('rejects non-finite and out-of-range efficiency values', () => {
    expect(() =>
      calculateAdvancedEngineering({
        ...input,
        assumptions: {
          ...input.assumptions,
          inverterEfficiency: Number.NaN,
        },
      }),
    ).toThrow(/inverterEfficiency/);
    expect(() =>
      calculateAdvancedEngineering({
        ...input,
        assumptions: {
          ...input.assumptions,
          inverterEfficiency: 1.1,
        },
      }),
    ).toThrow(/inverterEfficiency/);
  });
});

describe('component and compatibility validation', () => {
  const inverter: InverterSpecification = {
    id: 'inv',
    manufacturer: 'Synthetic',
    model: 'Synthetic inverter',
    source,
    verificationStatus: 'verified',
    continuousRealPowerW: 5000,
    continuousApparentPowerVa: 6000,
    ratedPowerFactor: 0.83,
    conversionEfficiency: 0.95,
    surgePowerW: 9000,
    surgeDurationSeconds: 10,
    acVoltageV: 230,
    acFrequencyHz: 50,
    dcVoltageRangeV: { minimum: 38, maximum: 66 },
    temperatureDerating: {
      minimumTemperatureC: -10,
      maximumTemperatureC: 50,
      deratingFactor: 0.8,
    },
    batterySideContinuousPowerW: 5000,
    batterySidePeakPowerW: 9000,
    batterySidePeakDurationSeconds: 10,
    batterySideMaximumCurrentA: 110,
    chargeCurrentLimitA: 70,
    supportedBatteryVoltagesV: [48],
  };

  const battery: BatterySpecification = {
    id: 'bat',
    manufacturer: 'Synthetic',
    model: 'Synthetic battery',
    source,
    verificationStatus: 'verified',
    nominalVoltageV: 48,
    nominalCapacityAh: 100,
    nominalCapacityKwh: 4.8,
    depthOfDischarge: 0.8,
    continuousDischargeCurrentA: 100,
    peakDischargeCurrentA: 200,
    peakDischargeDurationSeconds: 10,
    chargeCurrentLimitA: 70,
    operatingTemperatureC: { minimum: -10, maximum: 50 },
  };

  it('passes a mathematically and physically complete synthetic compatibility case', () => {
    const result = checkInverterBatteryCompatibility(inverter, battery, {
      batterySideContinuousPowerW: 4000,
      batterySidePeakPowerW: 8000,
      requiredSurgeDurationSeconds: 5,
      batteryNominalVoltageV: 48,
    });
    expect(result.status).toBe('PASS');
  });

  it('fails compatibility rather than upgrading provisional data', () => {
    const result = checkInverterBatteryCompatibility(
      { ...inverter, verificationStatus: 'provisional' },
      battery,
      {
        batterySideContinuousPowerW: 4000,
        batterySidePeakPowerW: 8000,
        requiredSurgeDurationSeconds: 5,
        batteryNominalVoltageV: 48,
      },
    );
    expect(result.status).toBe('UNAVAILABLE');
  });

  it('checks temperature-adjusted panel/controller array limits', () => {
    const panel: SolarPanelSpecification = {
      id: 'panel',
      manufacturer: 'Synthetic',
      model: 'Synthetic panel',
      source,
      verificationStatus: 'verified',
      ratedPowerW: 550,
      vocV: 50,
      vmpV: 40,
      iscA: 14,
      impA: 13,
      maximumSystemVoltageV: 1000,
      temperatureCoefficientVocPercentPerC: -0.3,
      temperatureCoefficientPowerPercentPerC: -0.4,
    };
    const controller: SolarControllerSpecification = {
      id: 'controller',
      manufacturer: 'Synthetic',
      model: 'Synthetic controller',
      source,
      verificationStatus: 'verified',
      supportedBatteryVoltageV: [48],
      mpptVoltageRangeV: { minimum: 60, maximum: 450 },
      maximumPvVoltageV: 500,
      maximumInputCurrentA: 30,
      maximumPvInputPowerW: 4000,
      maximumOutputChargingCurrentA: 70,
      mpptChannelCount: 1,
    };
    const result = checkPanelControllerCompatibility(
      panel,
      controller,
      {
        seriesModules: 2,
        parallelStrings: 2,
        minimumOperatingTemperatureC: 0,
        operatingTemperatureC: 25,
        batteryNominalVoltageV: 48,
      },
    );
    expect(result.status).toBe('PASS');
  });

  const panel: SolarPanelSpecification = {
    id: 'panel',
    manufacturer: 'Synthetic',
    model: 'Synthetic panel',
    source,
    verificationStatus: 'verified',
    ratedPowerW: 550,
    vocV: 50,
    vmpV: 40,
    iscA: 14,
    impA: 13,
    maximumSystemVoltageV: 1000,
    temperatureCoefficientVocPercentPerC: -0.3,
    temperatureCoefficientPowerPercentPerC: -0.4,
  };

  const controller: SolarControllerSpecification = {
    id: 'controller',
    manufacturer: 'Synthetic',
    model: 'Synthetic controller',
    source,
    verificationStatus: 'verified',
    supportedBatteryVoltageV: [48],
    mpptVoltageRangeV: { minimum: 60, maximum: 450 },
    maximumPvVoltageV: 500,
    maximumInputCurrentA: 30,
    maximumPvInputPowerW: 4000,
    maximumOutputChargingCurrentA: 70,
    mpptChannelCount: 1,
  };

  it('detects undersized inverter continuous real and apparent power', () => {
    const undersizedInverter: InverterSpecification = {
      ...inverter,
      continuousRealPowerW: 1000,
      continuousApparentPowerVa: 1100,
    };
    const result = calculateAdvancedEngineering(
      {
        ...input,
        selectedInverterId: inverter.id,
        selectedBatteryId: battery.id,
        selectedPanelId: panel.id,
        selectedControllerId: controller.id,
        arrayConfiguration: {
          seriesModules: 2,
          parallelStrings: 2,
          minimumOperatingTemperatureC: 0,
          operatingTemperatureC: 25,
        },
      },
      {
        version: 'test-1',
        inverters: [undersizedInverter],
        batteries: [{ ...battery, nominalCapacityKwh: 10, nominalCapacityAh: 208.33 }],
        panels: [panel],
        controllers: [controller],
      },
    );
    expect(result.compatibility.inverterBattery.status).toBe('FAIL');
    expect(result.eligibility).toBe('COMPATIBILITY_FAILED');
    expect(
      result.compatibility.inverterBattery.checks.some(
        (c) => c.name === 'inverter-continuous-real-power' && c.status === 'FAIL',
      ),
    ).toBe(true);
    expect(
      result.compatibility.inverterBattery.checks.some(
        (c) => c.name === 'inverter-continuous-apparent-power' && c.status === 'FAIL',
      ),
    ).toBe(true);
  });

  it('detects insufficient surge power and surge duration', () => {
    const weakSurgeInverter: InverterSpecification = {
      ...inverter,
      surgePowerW: 500,
      surgeDurationSeconds: 0.5,
    };
    const result = checkInverterBatteryCompatibility(weakSurgeInverter, battery, {
      batterySideContinuousPowerW: 1000,
      batterySidePeakPowerW: 1500,
      requiredSurgeDurationSeconds: 2,
      batteryNominalVoltageV: 48,
      requiredSurgePowerW: 2000,
    });
    expect(result.status).toBe('FAIL');
    expect(
      result.checks.some((c) => c.name === 'inverter-surge-power' && c.status === 'FAIL'),
    ).toBe(true);
    expect(
      result.checks.some((c) => c.name === 'inverter-surge-duration' && c.status === 'FAIL'),
    ).toBe(true);
  });

  it('detects battery usable capacity insufficiency', () => {
    const smallBattery: BatterySpecification = {
      ...battery,
      nominalCapacityKwh: 2.4,
      nominalCapacityAh: 50,
    };
    const result = checkInverterBatteryCompatibility(inverter, smallBattery, {
      batterySideContinuousPowerW: 1500,
      batterySidePeakPowerW: 2000,
      requiredSurgeDurationSeconds: 1,
      batteryNominalVoltageV: 48,
      requiredBatteryUsableKwh: 5.0,
    });
    expect(result.status).toBe('FAIL');
    expect(
      result.checks.some((c) => c.name === 'battery-usable-capacity' && c.status === 'FAIL'),
    ).toBe(true);
  });

  it('detects inverter-battery and controller-battery voltage incompatibility', () => {
    const bat24v: BatterySpecification = { ...battery, nominalVoltageV: 24 };
    const invBat = checkInverterBatteryCompatibility(inverter, bat24v, {
      batterySideContinuousPowerW: 1000,
      batterySidePeakPowerW: 1000,
      requiredSurgeDurationSeconds: 1,
      batteryNominalVoltageV: 48,
    });
    expect(invBat.status).toBe('FAIL');
    expect(
      invBat.checks.some((c) => c.name === 'battery-voltage' && c.status === 'FAIL'),
    ).toBe(true);

    const panelCtrl = checkPanelControllerCompatibility(panel, controller, {
      seriesModules: 2,
      parallelStrings: 2,
      minimumOperatingTemperatureC: 0,
      operatingTemperatureC: 25,
      batteryNominalVoltageV: 24,
    });
    expect(panelCtrl.status).toBe('FAIL');
    expect(
      panelCtrl.checks.some(
        (c) => c.name === 'controller-battery-voltage' && c.status === 'FAIL',
      ),
    ).toBe(true);
  });

  it('detects controller operating-limit violations (Voc, Vmp, Isc, power)', () => {
    const overVoltage = checkPanelControllerCompatibility(panel, controller, {
      seriesModules: 11,
      parallelStrings: 1,
      minimumOperatingTemperatureC: -10,
      operatingTemperatureC: 25,
    });
    expect(overVoltage.status).toBe('FAIL');
    expect(
      overVoltage.checks.some((c) => c.name === 'array-voc' && c.status === 'FAIL'),
    ).toBe(true);

    const underMppt = checkPanelControllerCompatibility(panel, controller, {
      seriesModules: 1,
      parallelStrings: 1,
      minimumOperatingTemperatureC: 0,
      operatingTemperatureC: 25,
    });
    expect(underMppt.status).toBe('FAIL');
    expect(
      underMppt.checks.some((c) => c.name === 'array-vmp' && c.status === 'FAIL'),
    ).toBe(true);

    const overCurrent = checkPanelControllerCompatibility(panel, controller, {
      seriesModules: 2,
      parallelStrings: 3,
      minimumOperatingTemperatureC: 0,
      operatingTemperatureC: 25,
    });
    expect(overCurrent.status).toBe('FAIL');
    expect(
      overCurrent.checks.some((c) => c.name === 'array-isc' && c.status === 'FAIL'),
    ).toBe(true);
  });

  it('handles incomplete equipment records and missing solar data safely', () => {
    const incompleteInverter: InverterSpecification = {
      ...inverter,
      surgeDurationSeconds: undefined,
    };
    const invCheck = checkInverterBatteryCompatibility(incompleteInverter, battery, {
      batterySideContinuousPowerW: 1000,
      batterySidePeakPowerW: 1000,
      requiredSurgeDurationSeconds: 1,
      batteryNominalVoltageV: 48,
    });
    expect(invCheck.status).toBe('UNAVAILABLE');

    const noSolarResult = calculateAdvancedEngineering({
      ...input,
      selectedInverterId: inverter.id,
      selectedBatteryId: battery.id,
      selectedPanelId: panel.id,
      selectedControllerId: controller.id,
      arrayConfiguration: {
        seriesModules: 2,
        parallelStrings: 2,
        minimumOperatingTemperatureC: 0,
        operatingTemperatureC: 25,
      },
    }, {
      version: 'test-1',
      inverters: [inverter],
      batteries: [{ ...battery, nominalCapacityKwh: 10, nominalCapacityAh: 208.33 }],
      panels: [panel],
      controllers: [controller],
    });
    expect(noSolarResult.eligibility).toBe('SOLAR_RESOURCE_UNAVAILABLE');
  });

  it('rejects invalid array configuration and panel fuse violations', () => {
    const invalidConfig = checkPanelControllerCompatibility(panel, controller, {
      seriesModules: 0,
      parallelStrings: 2,
      minimumOperatingTemperatureC: 0,
      operatingTemperatureC: 25,
    });
    expect(invalidConfig.status).toBe('UNAVAILABLE');

    const fusedPanel: SolarPanelSpecification = {
      ...panel,
      maximumSeriesFuseA: 20,
    };
    const fuseViolation = checkPanelControllerCompatibility(
      fusedPanel,
      controller,
      {
        seriesModules: 2,
        parallelStrings: 3,
        minimumOperatingTemperatureC: 0,
        operatingTemperatureC: 25,
      },
    );
    expect(fuseViolation.status).toBe('FAIL');
    expect(
      fuseViolation.checks.some(
        (check) =>
          check.name === 'parallel-string-fuse' && check.status === 'FAIL',
      ),
    ).toBe(true);
  });

  it('enforces boundary conditions at exact equality thresholds', () => {
    const boundaryResult = checkInverterBatteryCompatibility(inverter, battery, {
      batterySideContinuousPowerW: 4800,
      batterySidePeakPowerW: 9600,
      requiredSurgeDurationSeconds: 10,
      batteryNominalVoltageV: 48,
      minimumContinuousRealPowerW: 5000,
      minimumContinuousApparentPowerVa: 6000,
      requiredSurgePowerW: 9000,
      requiredBatteryUsableKwh: 4.8 * 0.8,
    });
    expect(boundaryResult.status).toBe('PASS');
  });
});
