import type { SolarParameters, SolarResult } from './types.js';
import { validateEfficiency } from './validation.js';

export function calculateRequiredPvCapacity(
  daytimeEnergyKwh: number,
  nighttimeEnergyKwh: number,
  parameters: SolarParameters,
): SolarResult {
  const errors = [];
  if (!Number.isFinite(daytimeEnergyKwh) || daytimeEnergyKwh < 0) {
    errors.push({ field: 'daytimeEnergyKwh', message: 'daytimeEnergyKwh must be non-negative' });
  }
  if (!Number.isFinite(nighttimeEnergyKwh) || nighttimeEnergyKwh < 0) {
    errors.push({ field: 'nighttimeEnergyKwh', message: 'nighttimeEnergyKwh must be non-negative' });
  }
  if (!Number.isFinite(parameters.panelWattageW) || parameters.panelWattageW <= 0) {
    errors.push({ field: 'panelWattageW', message: 'panelWattageW must be greater than zero' });
  }
  errors.push(...validateEfficiency(
    parameters.batteryRoundTripEfficiency,
    'batteryRoundTripEfficiency',
  ));

  let dailyYieldKwhPerKwp: number;
  if (parameters.resource.type === 'yield') {
    dailyYieldKwhPerKwp = parameters.resource.dailyYieldKwhPerKwp;
    if (!Number.isFinite(dailyYieldKwhPerKwp) || dailyYieldKwhPerKwp <= 0) {
      errors.push({
        field: 'dailyYieldKwhPerKwp',
        message: 'dailyYieldKwhPerKwp must be greater than zero',
      });
    }
  } else {
    const psh = parameters.resource.peakSunHours;
    const performanceRatio = parameters.resource.performanceRatio;
    if (!Number.isFinite(psh) || psh <= 0) {
      errors.push({ field: 'peakSunHours', message: 'peakSunHours must be greater than zero' });
    }
    if (!Number.isFinite(performanceRatio) || performanceRatio <= 0 || performanceRatio > 1) {
      errors.push({
        field: 'performanceRatio',
        message: 'performanceRatio must be greater than 0 and no greater than 1',
      });
    }
    dailyYieldKwhPerKwp = psh * performanceRatio;
  }

  if (errors.length > 0) {
    throw new Error(errors.map(e => `${e.field}: ${e.message}`).join('; '));
  }

  const requiredPvEnergyKwh =
    daytimeEnergyKwh + nighttimeEnergyKwh / parameters.batteryRoundTripEfficiency;
  const requiredCapacityKwp = requiredPvEnergyKwh / dailyYieldKwhPerKwp;
  const panelCount = Math.ceil(requiredCapacityKwp * 1000 / parameters.panelWattageW);
  const installedCapacityKwp = panelCount * parameters.panelWattageW / 1000;
  const estimatedDailyGenerationKwh = installedCapacityKwp * dailyYieldKwhPerKwp;

  return {
    requiredPvEnergyKwh,
    requiredCapacityKwp,
    panelCount,
    installedCapacityKwp,
    estimatedDailyGenerationKwh,
  };
}
