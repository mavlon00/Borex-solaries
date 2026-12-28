import type { ApplianceInput, InverterParameters, InverterResult } from './types.js';
import { validateAppliance, validateEfficiency } from './validation.js';

export function calculateInverterRequirements(
  appliances: readonly ApplianceInput[],
  parameters: InverterParameters,
  requiredSurgePowerW: number,
): InverterResult {
  const applianceErrors = appliances.flatMap(validateAppliance);
  const efficiencyErrors = validateEfficiency(parameters.outputDeratingFactor, 'outputDeratingFactor');
  if (parameters.inverterEfficiency !== undefined) {
    efficiencyErrors.push(...validateEfficiency(parameters.inverterEfficiency, 'inverterEfficiency'));
  }
  if (parameters.inverterRatedPowerFactor !== undefined) {
    if (!Number.isFinite(parameters.inverterRatedPowerFactor)
      || parameters.inverterRatedPowerFactor <= 0
      || parameters.inverterRatedPowerFactor > 1) {
      efficiencyErrors.push({
        field: 'inverterRatedPowerFactor',
        message: 'inverterRatedPowerFactor must be greater than 0 and no greater than 1',
      });
    }
  }
  if (requiredSurgePowerW < 0) {
    efficiencyErrors.push({ field: 'requiredSurgePowerW', message: 'requiredSurgePowerW must not be negative' });
  }
  if (applianceErrors.length > 0 || efficiencyErrors.length > 0) {
    throw new Error([
      ...applianceErrors,
      ...efficiencyErrors,
    ].map(e => `${e.field}: ${e.message}`).join('; '));
  }

  let simultaneousRealPowerW = 0;
  let simultaneousApparentPowerVA = 0;
  for (const appliance of appliances) {
    if (appliance.includedInScenario === false) continue;
    if (appliance.powerFactor === undefined) {
      throw new Error('powerFactor: Power factor is required for inverter apparent-power calculation');
    }
    const demandFactor = appliance.includedInScenario === undefined
      ? appliance.demandFactor ?? 0
      : appliance.includedInScenario
        ? 1
        : 0;
    const realPowerW = appliance.quantity * appliance.unitWatts * demandFactor;
    simultaneousRealPowerW += realPowerW;
    simultaneousApparentPowerVA += realPowerW / appliance.powerFactor;
  }

  return {
    minimumContinuousRealPowerW: simultaneousRealPowerW / parameters.outputDeratingFactor,
    minimumContinuousApparentPowerVA: simultaneousApparentPowerVA / parameters.outputDeratingFactor,
    requiredSurgePowerW,
  };
}
