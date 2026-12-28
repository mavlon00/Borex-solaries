import { describe, expect, it } from 'vitest';

import type { Load } from '../persistence/types';
import { buildEngineeringRequest } from './request';

const load: Load = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Synthetic load',
  category: 'Other',
  watts: 1000,
  qty: 1,
  hours: 5,
  daytimeHours: 3,
  nighttimeHours: 2,
  period: 'Both',
  critical: true,
  surge: 1,
};

const form = {
  backupDurationHours: '5',
  batteryNominalVoltageV: '48',
  inverterEfficiency: '0.9',
  outputDeratingFactor: '0.8',
  batteryDepthOfDischarge: '0.8',
  batteryDischargeEfficiency: '0.95',
  batteryChargingEfficiency: '0.9',
  pvSideEfficiency: '0.85',
  wiringEfficiency: '0.98',
  latitude: '6',
  longitude: '3',
  selectedInverterId: '',
  selectedBatteryId: '',
  selectedPanelId: '',
  selectedControllerId: '',
  seriesModules: '2',
  parallelStrings: '1',
  minimumOperatingTemperatureC: '0',
  operatingTemperatureC: '25',
};

describe('buildEngineeringRequest', () => {
  it('builds a backend-authoritative advanced sizing request', () => {
    const request = buildEngineeringRequest(
      [load],
      form,
      '22222222-2222-4222-8222-222222222222',
      '33333333-3333-4333-8333-333333333333',
      'Test project',
      2,
    );
    expect(request).toMatchObject({
      projectId: '22222222-2222-4222-8222-222222222222',
      localId: '33333333-3333-4333-8333-333333333333',
      name: 'Test project — advanced sizing',
      expectedVersion: 2,
      assumptions: {
        backupDurationHours: 5,
        batteryNominalVoltageV: 48,
      },
      solarResourceRequest: {
        latitude: 6,
        longitude: 3,
      },
      arrayConfiguration: {
        seriesModules: 2,
        parallelStrings: 1,
        minimumOperatingTemperatureC: 0,
        operatingTemperatureC: 25,
      },
    });
    expect(request.appliances[0]).toMatchObject({
      id: load.id,
      quantity: 1,
      unitWatts: 1000,
      daytimeHours: 3,
      nighttimeHours: 2,
      includedInScenario: true,
    });
  });

  it('rejects incomplete engineering assumptions', () => {
    expect(() =>
      buildEngineeringRequest(
        [load],
        { ...form, inverterEfficiency: '' },
        undefined,
        '33333333-3333-4333-8333-333333333333',
        'Test project',
      ),
    ).toThrow(/positive number/);
  });
});
