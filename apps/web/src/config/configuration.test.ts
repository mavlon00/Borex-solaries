import { describe, expect, it } from 'vitest';
import {
  applianceCatalogue,
  nigerianSolarResourceConfiguration,
  lossAccountingConfiguration,
  validateApplianceCatalogueRecord,
  validateLossAccountingBoundary,
  validateSolarResourceConfiguration,
  validateInverterCatalogueRecord,
  validateLithiumBatteryCatalogueRecord,
  validateSolarPanelCatalogueRecord,
  validateInverterBatteryCompatibility,
  validatePanelInverterCompatibility,
  engineeringConfiguration,
  inverterCatalogue,
  type InverterCatalogueDefinition,
  type LithiumBatteryCatalogueDefinition,
  type SolarPanelCatalogueDefinition,
} from './index';

describe('catalogue and configuration validation', () => {
  it('keeps the Victron datasheet record provisional and leaves MPPT/surge-duration fields missing', () => {
    const record = inverterCatalogue.find(item => item.id === 'victron-multiplus-ii-48-5000-70-50');
    expect(record).toBeDefined();
    expect(record?.status).toBe('provisional');
    expect(record?.continuousRealPowerKw).toBe(4);
    expect(record?.apparentPowerKva).toBe(5);
    expect(record?.surgePowerW).toBe(9000);
    expect(record?.efficiency).toBe(0.95);
    expect(record?.dcInputVoltageRangeV).toEqual({ minimum: 38, maximum: 66 });
    expect(record?.chargeCurrentLimitA).toBe(70);
    expect(record?.mpptVoltageRangeV).toBeUndefined();
    expect(record?.peakPowerDurationSeconds).toBeUndefined();
  });
  it('records legacy appliance defaults as provisional and editable', () => {
    expect(applianceCatalogue.length).toBeGreaterThan(0);
    for (const appliance of applianceCatalogue) {
      expect(validateApplianceCatalogueRecord(appliance)).toEqual([]);
      expect(appliance.wattageEditable).toBe(true);
      expect(appliance.status).toBe('provisional');
      expect(appliance.source.limitations).toContain('not manufacturer-verified');
    }
  });

  it('does not silently accept an incomplete inverter record', () => {
    const inverter: InverterCatalogueDefinition = {
      id: 'inverter-test',
      manufacturer: null,
      model: null,
      supportedBatteryVoltagesV: [],
      status: 'unverified',
      source: null,
    };
    const errors = validateInverterCatalogueRecord(inverter);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some(error => error.field === 'manufacturer')).toBe(true);
  });

  it('does not silently accept an incomplete battery record', () => {
    const battery: LithiumBatteryCatalogueDefinition = {
      id: 'battery-test',
      manufacturer: null,
      model: null,
      supportedInverterIds: [],
      status: 'unverified',
      source: null,
    };
    expect(validateLithiumBatteryCatalogueRecord(battery).length).toBeGreaterThan(0);
  });

  it('does not silently accept an incomplete panel record', () => {
    const panel: SolarPanelCatalogueDefinition = {
      id: 'panel-test',
      manufacturer: null,
      model: null,
      status: 'unverified',
      source: null,
    };
    expect(validateSolarPanelCatalogueRecord(panel).length).toBeGreaterThan(0);
  });

  it('rejects unresolved Nigerian solar-resource configuration', () => {
    expect(validateSolarResourceConfiguration(nigerianSolarResourceConfiguration))
      .toContainEqual(expect.objectContaining({ field: 'records' }));
  });

  it('rejects an unresolved loss-accounting boundary', () => {
    expect(validateLossAccountingBoundary(lossAccountingConfiguration))
      .toContainEqual(expect.objectContaining({ field: 'systemBoundary' }));
  });

  it('rejects incompatible battery voltage and inverter discharge power', () => {
    const inverter: InverterCatalogueDefinition = {
      id: 'inverter',
      manufacturer: 'Test Source',
      model: 'Test Model',
      continuousRealPowerKw: 5,
      apparentPowerKva: 5,
      ratedPowerFactor: 1,
      surgePowerW: 10000,
      surgeDurationSeconds: 5,
      efficiency: 0.95,
      dcInputVoltageV: 48,
      mpptVoltageRangeV: { minimum: 100, maximum: 500 },
      mpptCurrentLimitA: 20,
      supportedBatteryVoltagesV: [48],
      status: 'verified',
      source: {
        name: 'Test datasheet',
        limitations: 'Test record for validation only',
      },
    };
    const battery: LithiumBatteryCatalogueDefinition = {
      id: 'battery',
      manufacturer: 'Test Source',
      model: 'Test Model',
      nominalVoltageV: 24,
      nominalCapacityKwh: 5,
      depthOfDischarge: 0.8,
      continuousDischargeCurrentA: 100,
      supportedInverterIds: ['inverter'],
      status: 'verified',
      source: {
        name: 'Test datasheet',
        limitations: 'Test record for validation only',
      },
    };
    expect(validateInverterBatteryCompatibility(inverter, battery).length).toBeGreaterThan(0);
  });

  it('rejects panel Voc outside one-panel MPPT limits', () => {
    const inverter: InverterCatalogueDefinition = {
      id: 'inverter',
      manufacturer: 'Test Source',
      model: 'Test Model',
      continuousRealPowerKw: 5,
      apparentPowerKva: 5,
      ratedPowerFactor: 1,
      surgePowerW: 10000,
      surgeDurationSeconds: 5,
      efficiency: 0.95,
      dcInputVoltageV: 48,
      mpptVoltageRangeV: { minimum: 100, maximum: 500 },
      mpptCurrentLimitA: 20,
      supportedBatteryVoltagesV: [48],
      status: 'verified',
      source: { name: 'Test datasheet', limitations: 'Test record for validation only' },
    };
    const panel: SolarPanelCatalogueDefinition = {
      id: 'panel',
      manufacturer: 'Test Source',
      model: 'Test Model',
      ratedWattageW: 550,
      vocV: 50,
      vmpV: 42,
      iscA: 14,
      impA: 13,
      status: 'verified',
      source: { name: 'Test datasheet', limitations: 'Test record for validation only' },
    };
    expect(validatePanelInverterCompatibility(panel, inverter))
      .toContainEqual(expect.objectContaining({ field: 'panelVoc' }));
  });
});
