import type { ApplianceInput, ValidationError } from './types.js';

export const validateFiniteNonNegative = (
  value: number,
  field: string,
  allowZero = true,
): ValidationError[] => {
  if (!Number.isFinite(value) || value < 0 || (!allowZero && value === 0)) {
    return [{ field, message: `${field} must be a finite ${allowZero ? 'non-negative' : 'positive'} number` }];
  }
  return [];
};

export function validateAppliance(appliance: ApplianceInput): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!appliance.name.trim()) {
    errors.push({ field: 'name', message: 'Appliance name is required' });
  }
  if (!Number.isInteger(appliance.quantity) || appliance.quantity <= 0) {
    errors.push({ field: 'quantity', message: 'Quantity must be an integer greater than zero' });
  }
  errors.push(...validateFiniteNonNegative(appliance.unitWatts, 'unitWatts', false));

  for (const [field, value] of [
    ['daytimeHours', appliance.daytimeHours],
    ['nighttimeHours', appliance.nighttimeHours],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 24) {
      errors.push({ field, message: `${field} must be between 0 and 24 hours` });
    }
  }

  if (appliance.daytimeHours + appliance.nighttimeHours > 24) {
    errors.push({
      field: 'usageHours',
      message: 'Combined daytime and nighttime usage must not exceed 24 hours',
    });
  }
  if (appliance.daytimeHours === 0 && appliance.nighttimeHours === 0) {
    errors.push({
      field: 'usageHours',
      message: 'At least one of daytime or nighttime usage must be greater than zero',
    });
  }
  if (
    appliance.powerFactor !== undefined &&
    (!Number.isFinite(appliance.powerFactor) || appliance.powerFactor <= 0 || appliance.powerFactor > 1)
  ) {
    errors.push({ field: 'powerFactor', message: 'Power factor must be greater than 0 and no greater than 1' });
  }
  if (
    appliance.startingMultiplier !== undefined &&
    (!Number.isFinite(appliance.startingMultiplier) || appliance.startingMultiplier < 1)
  ) {
    errors.push({ field: 'startingMultiplier', message: 'Starting multiplier must be no less than 1' });
  }
  if (
    appliance.demandFactor !== undefined &&
    (!Number.isFinite(appliance.demandFactor) || appliance.demandFactor < 0 || appliance.demandFactor > 1)
  ) {
    errors.push({ field: 'demandFactor', message: 'Demand factor must be between 0 and 1' });
  }
  return errors;
}

export function validateEfficiency(value: number, field: string): ValidationError[] {
  if (!Number.isFinite(value) || value <= 0 || value > 1) {
    return [{ field, message: `${field} must be greater than 0 and no greater than 1` }];
  }
  return [];
}
