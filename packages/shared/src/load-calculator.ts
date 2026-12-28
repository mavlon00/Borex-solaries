import type { ApplianceInput, LoadResult, SurgeResult } from './types.js';
import { METHODOLOGY_VERSION } from './types.js';
import { validateAppliance } from './validation.js';

export function calculateLoadSummary(appliances: readonly ApplianceInput[]): LoadResult {
  const errors = appliances.flatMap(validateAppliance);
  if (errors.length > 0) {
    throw new Error(`Invalid appliance input: ${errors.map(e => `${e.field}: ${e.message}`).join('; ')}`);
  }

  let connectedLoadW = 0;
  let simultaneousLoadW = 0;
  let dailyEnergyKwh = 0;
  let daytimeEnergyKwh = 0;
  let nighttimeEnergyKwh = 0;

  for (const appliance of appliances) {
    const ratedPowerW = appliance.quantity * appliance.unitWatts;
    const demandFactor = appliance.includedInScenario === undefined
      ? appliance.demandFactor
      : appliance.includedInScenario
        ? 1
        : 0;

    connectedLoadW += ratedPowerW;
    if (demandFactor !== undefined) {
      simultaneousLoadW += ratedPowerW * demandFactor;
    }

    daytimeEnergyKwh += ratedPowerW * appliance.daytimeHours / 1000;
    nighttimeEnergyKwh += ratedPowerW * appliance.nighttimeHours / 1000;
  }

  dailyEnergyKwh = daytimeEnergyKwh + nighttimeEnergyKwh;

  return {
    methodologyVersion: METHODOLOGY_VERSION,
    connectedLoadW,
    simultaneousLoadW,
    dailyEnergyKwh,
    daytimeEnergyKwh,
    nighttimeEnergyKwh,
  };
}

export function calculateHighestSingleApplianceSurge(
  appliances: readonly ApplianceInput[],
): SurgeResult {
  const errors = appliances.flatMap(validateAppliance);
  if (errors.length > 0) {
    throw new Error(`Invalid appliance input: ${errors.map(e => `${e.field}: ${e.message}`).join('; ')}`);
  }

  let requiredSurgePowerW = 0;
  for (const appliance of appliances) {
    if (appliance.includedInScenario === false) continue;
    if (appliance.startingMultiplier === undefined) continue;
    const ratedPowerW = appliance.quantity * appliance.unitWatts;
    const otherActivePowerW = appliances
      .filter(candidate => candidate.id !== appliance.id && candidate.includedInScenario !== false)
      .reduce((sum, candidate) => sum + candidate.quantity * candidate.unitWatts, 0);
    requiredSurgePowerW = Math.max(
      requiredSurgePowerW,
      otherActivePowerW + ratedPowerW * appliance.startingMultiplier,
    );
  }

  return { requiredSurgePowerW, scenario: 'highest-rated-single-appliance' };
}
