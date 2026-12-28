import type {
  AdvancedEngineeringInput,
  SolarResourceInput,
} from './advanced-types.js';
import type { ValidationError } from './types.js';
import {
  validateAppliance,
  validateEfficiency,
  validateFiniteNonNegative,
} from './validation.js';

export function validateAdvancedEngineeringInput(
  input: AdvancedEngineeringInput,
): ValidationError[] {
  const errors = input.appliances.flatMap((appliance) =>
    validateAppliance(appliance),
  );
  const assumptions = input.assumptions;
  errors.push(
    ...validateEfficiency(
      assumptions.inverterEfficiency,
      'inverterEfficiency',
    ),
    ...validateEfficiency(
      assumptions.outputDeratingFactor,
      'outputDeratingFactor',
    ),
    ...validateEfficiency(
      assumptions.batteryDepthOfDischarge,
      'batteryDepthOfDischarge',
    ),
    ...validateEfficiency(
      assumptions.batteryDischargeEfficiency,
      'batteryDischargeEfficiency',
    ),
    ...validateEfficiency(
      assumptions.batteryChargingEfficiency,
      'batteryChargingEfficiency',
    ),
    ...validateEfficiency(
      assumptions.pvSideEfficiency,
      'pvSideEfficiency',
    ),
    ...validateEfficiency(
      assumptions.wiringEfficiency,
      'wiringEfficiency',
    ),
  );
  errors.push(
    ...validateFiniteNonNegative(
      assumptions.backupDurationHours,
      'backupDurationHours',
      false,
    ),
    ...validateFiniteNonNegative(
      assumptions.batteryNominalVoltageV,
      'batteryNominalVoltageV',
      false,
    ),
  );
  for (const appliance of input.appliances) {
    if (
      appliance.startingDurationSeconds !== undefined &&
      (!Number.isFinite(appliance.startingDurationSeconds) ||
        appliance.startingDurationSeconds <= 0)
    ) {
      errors.push({
        field: 'startingDurationSeconds',
        message:
          'startingDurationSeconds must be a finite positive number',
      });
    }
  }
  return errors;
}

export function validateSolarResource(
  resource: SolarResourceInput,
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!resource.source.sourceName.trim()) {
    errors.push({
      field: 'source.sourceName',
      message: 'source.sourceName is required',
    });
  }
  if (!resource.datasetVersion.trim()) {
    errors.push({
      field: 'datasetVersion',
      message: 'datasetVersion is required',
    });
  }
  if (!resource.retrievedAt.trim()) {
    errors.push({
      field: 'retrievedAt',
      message: 'retrievedAt is required',
    });
  }
  if (
    !Number.isFinite(resource.latitude) ||
    resource.latitude < -90 ||
    resource.latitude > 90
  ) {
    errors.push({
      field: 'latitude',
      message: 'latitude must be finite and between -90 and 90',
    });
  }
  if (
    !Number.isFinite(resource.longitude) ||
    resource.longitude < -180 ||
    resource.longitude > 180
  ) {
    errors.push({
      field: 'longitude',
      message: 'longitude must be finite and between -180 and 180',
    });
  }
  errors.push(
    ...validateFiniteNonNegative(
      resource.dailyYieldKwhPerKwp,
      'dailyYieldKwhPerKwp',
      false,
    ),
  );
  return errors;
}
