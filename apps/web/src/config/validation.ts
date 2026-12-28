import type {
  ApplianceCatalogueDefinition,
  InverterCatalogueDefinition,
  LithiumBatteryCatalogueDefinition,
  SolarPanelCatalogueDefinition,
  LossAccountingBoundary,
  SolarResourceConfiguration,
  ValidationError,
} from './types';

const missing = (field: string, record: string): ValidationError => ({
  field,
  message: `${record} is missing required engineering data: ${field}`,
});

export function validateApplianceCatalogueRecord(
  record: ApplianceCatalogueDefinition,
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!record.name.trim()) errors.push(missing('name', record.id));
  if (!record.category.trim()) errors.push(missing('category', record.id));
  if (!Number.isFinite(record.defaultWattageW) || record.defaultWattageW <= 0) {
    errors.push(missing('defaultWattageW', record.id));
  }
  if (record.powerFactor !== undefined
    && (!Number.isFinite(record.powerFactor) || record.powerFactor <= 0 || record.powerFactor > 1)) {
    errors.push({ field: 'powerFactor', message: `${record.id}: powerFactor must be greater than 0 and no greater than 1` });
  }
  if (record.startingMultiplier !== undefined
    && (!Number.isFinite(record.startingMultiplier) || record.startingMultiplier < 1)) {
    errors.push({ field: 'startingMultiplier', message: `${record.id}: startingMultiplier must be at least 1` });
  }
  return errors;
}

export function validateInverterCatalogueRecord(
  record: InverterCatalogueDefinition,
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!record.manufacturer?.trim()) errors.push(missing('manufacturer', record.id));
  if (!record.model?.trim()) errors.push(missing('model', record.id));
  if (record.continuousRealPowerKw === undefined
    || !Number.isFinite(record.continuousRealPowerKw)
    || record.continuousRealPowerKw <= 0) {
    errors.push(missing('continuousRealPowerKw', record.id));
  }
  if (record.apparentPowerKva === undefined
    || !Number.isFinite(record.apparentPowerKva)
    || record.apparentPowerKva <= 0) {
    errors.push(missing('apparentPowerKva', record.id));
  }
  if (record.ratedPowerFactor === undefined
    || !Number.isFinite(record.ratedPowerFactor)
    || record.ratedPowerFactor <= 0
    || record.ratedPowerFactor > 1) {
    errors.push(missing('ratedPowerFactor', record.id));
  }
  if (record.surgePowerW === undefined
    || !Number.isFinite(record.surgePowerW)
    || record.surgePowerW <= 0) {
    errors.push(missing('surgePowerW', record.id));
  }
  if (record.surgeDurationSeconds === undefined
    || !Number.isFinite(record.surgeDurationSeconds)
    || record.surgeDurationSeconds <= 0) {
    errors.push(missing('surgeDurationSeconds', record.id));
  }
  if (record.efficiency === undefined
    || !Number.isFinite(record.efficiency)
    || record.efficiency <= 0
    || record.efficiency > 1) {
    errors.push(missing('efficiency', record.id));
  }
  if (record.dcInputVoltageV === undefined
    || !Number.isFinite(record.dcInputVoltageV)
    || record.dcInputVoltageV <= 0) {
    errors.push(missing('dcInputVoltageV', record.id));
  }
  if (!record.mpptVoltageRangeV
    || record.mpptVoltageRangeV.minimum <= 0
    || record.mpptVoltageRangeV.maximum < record.mpptVoltageRangeV.minimum) {
    errors.push(missing('mpptVoltageRangeV', record.id));
  }
  if (!record.supportedBatteryVoltagesV.length) {
    errors.push(missing('supportedBatteryVoltagesV', record.id));
  }
  if (record.status === 'verified' && (!record.source || !record.source.name.trim())) {
    errors.push({
      field: 'source',
      message: `${record.id}: verified records require a complete source reference`,
    });
  }
  return errors;
}

export function validateLithiumBatteryCatalogueRecord(
  record: LithiumBatteryCatalogueDefinition,
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!record.manufacturer?.trim()) errors.push(missing('manufacturer', record.id));
  if (!record.model?.trim()) errors.push(missing('model', record.id));
  if (record.nominalVoltageV === undefined || record.nominalVoltageV <= 0) {
    errors.push(missing('nominalVoltageV', record.id));
  }
  if (record.nominalCapacityKwh === undefined || record.nominalCapacityKwh <= 0) {
    errors.push(missing('nominalCapacityKwh', record.id));
  }
  if (record.depthOfDischarge === undefined
    || record.depthOfDischarge <= 0
    || record.depthOfDischarge > 1) {
    errors.push(missing('depthOfDischarge', record.id));
  }
  if (record.continuousDischargeCurrentA === undefined
    || record.continuousDischargeCurrentA <= 0) {
    errors.push(missing('continuousDischargeCurrentA', record.id));
  }
  if (!record.supportedInverterIds.length) {
    errors.push(missing('supportedInverterIds', record.id));
  }
  if (record.status === 'verified' && !record.source) {
    errors.push({ field: 'source', message: `${record.id}: verified records require a source reference` });
  }
  return errors;
}

export function validateSolarPanelCatalogueRecord(
  record: SolarPanelCatalogueDefinition,
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!record.manufacturer?.trim()) errors.push(missing('manufacturer', record.id));
  if (!record.model?.trim()) errors.push(missing('model', record.id));
  if (record.ratedWattageW === undefined || record.ratedWattageW <= 0) {
    errors.push(missing('ratedWattageW', record.id));
  }
  for (const field of ['vocV', 'vmpV', 'iscA', 'impA'] as const) {
    const value = record[field];
    if (value === undefined || value <= 0) errors.push(missing(field, record.id));
  }
  if (record.status === 'verified' && !record.source) {
    errors.push({ field: 'source', message: `${record.id}: verified records require a source reference` });
  }
  return errors;
}

export function validateLossAccountingBoundary(
  boundary: LossAccountingBoundary,
): ValidationError[] {
  if (boundary.systemBoundary === null) {
    return [{ field: 'systemBoundary', message: 'PV and battery loss-accounting boundary is unresolved' }];
  }
  const efficiencyFields = [
    boundary.inverterEfficiency,
    boundary.batteryChargingEfficiency,
    boundary.batteryDischargeEfficiency,
    boundary.batteryRoundTripEfficiency,
  ];
  for (const value of efficiencyFields) {
    if (value !== undefined && (!Number.isFinite(value) || value <= 0 || value > 1)) {
      return [{ field: 'efficiency', message: 'Loss accounting efficiency must be greater than 0 and no greater than 1' }];
    }
  }
  return [];
}

export function validateSolarResourceConfiguration(
  configuration: SolarResourceConfiguration,
): ValidationError[] {
  if (configuration.authoritativeSources.length === 0) {
    return [{ field: 'authoritativeSources', message: 'At least one authoritative solar resource source is required' }];
  }
  if (configuration.records.length === 0) {
    return [{ field: 'records', message: 'No verified or approved Nigerian solar resource records are configured' }];
  }
  return [];
}

export function validateInverterBatteryCompatibility(
  inverter: InverterCatalogueDefinition,
  battery: LithiumBatteryCatalogueDefinition,
): ValidationError[] {
  const errors = [
    ...validateInverterCatalogueRecord(inverter),
    ...validateLithiumBatteryCatalogueRecord(battery),
  ];
  if (errors.length > 0) return errors;

  const batteryVoltage = battery.nominalVoltageV as number;
  if (!inverter.supportedBatteryVoltagesV.includes(batteryVoltage)) {
    errors.push({
      field: 'batteryVoltage',
      message: `${battery.id}: nominal voltage ${batteryVoltage} V is not supported by inverter ${inverter.id}`,
    });
  }

  const requiredDcPowerW = (inverter.continuousRealPowerKw as number) * 1000;
  const availableDcPowerW =
    batteryVoltage * (battery.continuousDischargeCurrentA as number);
  if (availableDcPowerW < requiredDcPowerW) {
    errors.push({
      field: 'continuousDischargePower',
      message: `${battery.id}: continuous discharge power is below inverter ${inverter.id} real-power requirement`,
    });
  }
  return errors;
}

export function validatePanelInverterCompatibility(
  panel: SolarPanelCatalogueDefinition,
  inverter: InverterCatalogueDefinition,
): ValidationError[] {
  const errors = [
    ...validateSolarPanelCatalogueRecord(panel),
    ...validateInverterCatalogueRecord(inverter),
  ];
  if (errors.length > 0) return errors;

  const voc = panel.vocV as number;
  const mppt = inverter.mpptVoltageRangeV as { minimum: number; maximum: number };
  if (voc < mppt.minimum || voc > mppt.maximum) {
    errors.push({
      field: 'panelVoc',
      message: `${panel.id}: one-panel Voc ${voc} V is outside inverter ${inverter.id} MPPT range ${mppt.minimum}-${mppt.maximum} V`,
    });
  }
  return errors;
}
