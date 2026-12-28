import type { BatteryParameters, BatteryResult } from './types.js';
import { validateEfficiency } from './validation.js';

export function calculateBatteryRequirements(
  backupEnergyKwh: number,
  averageAcPowerW: number,
  parameters: BatteryParameters,
): BatteryResult {
  const errors = [
    ...validateEfficiency(parameters.inverterEfficiency, 'inverterEfficiency'),
    ...validateEfficiency(parameters.depthOfDischarge, 'depthOfDischarge'),
    ...validateEfficiency(parameters.dischargeEfficiency, 'dischargeEfficiency'),
  ];
  if (!Number.isFinite(backupEnergyKwh) || backupEnergyKwh <= 0) {
    errors.push({ field: 'backupEnergyKwh', message: 'backupEnergyKwh must be greater than zero' });
  }
  if (!Number.isFinite(averageAcPowerW) || averageAcPowerW <= 0) {
    errors.push({ field: 'averageAcPowerW', message: 'averageAcPowerW must be greater than zero' });
  }
  if (!Number.isFinite(parameters.nominalVoltageV) || parameters.nominalVoltageV <= 0) {
    errors.push({ field: 'nominalVoltageV', message: 'nominalVoltageV must be greater than zero' });
  }
  if (!Number.isFinite(parameters.maxContinuousDischargeCurrentA)
    || parameters.maxContinuousDischargeCurrentA <= 0) {
    errors.push({
      field: 'maxContinuousDischargeCurrentA',
      message: 'maxContinuousDischargeCurrentA must be greater than zero',
    });
  }
  if (errors.length > 0) {
    throw new Error(errors.map(e => `${e.field}: ${e.message}`).join('; '));
  }

  const nominalCapacityKwh =
    backupEnergyKwh
    / (parameters.inverterEfficiency * parameters.depthOfDischarge * parameters.dischargeEfficiency);
  const usableCapacityKwh = nominalCapacityKwh * parameters.depthOfDischarge;
  const nominalCapacityAh = nominalCapacityKwh * 1000 / parameters.nominalVoltageV;
  const maximumContinuousDischargePowerW =
    parameters.nominalVoltageV * parameters.maxContinuousDischargeCurrentA;
  const estimatedBackupHours =
    usableCapacityKwh * parameters.dischargeEfficiency * parameters.inverterEfficiency
    / (averageAcPowerW / 1000);

  return {
    nominalCapacityKwh,
    usableCapacityKwh,
    nominalCapacityAh,
    estimatedBackupHours,
    maximumContinuousDischargePowerW,
  };
}

export function validateBatteryDischargeCompatibility(
  battery: BatteryResult,
  requiredInverterDcPowerW: number,
): { isCompatible: boolean; issue?: string } {
  if (!Number.isFinite(requiredInverterDcPowerW) || requiredInverterDcPowerW <= 0) {
    return {
      isCompatible: false,
      issue: 'requiredInverterDcPowerW must be greater than zero',
    };
  }
  if (battery.maximumContinuousDischargePowerW < requiredInverterDcPowerW) {
    return {
      isCompatible: false,
      issue: 'Battery maximum continuous discharge power is below the inverter DC power requirement',
    };
  }
  return { isCompatible: true };
}
