import type { Load } from '../persistence/types';

export type AdvancedSizingFormValues = {
  backupDurationHours: string;
  batteryNominalVoltageV: string;
  inverterEfficiency: string;
  outputDeratingFactor: string;
  batteryDepthOfDischarge: string;
  batteryDischargeEfficiency: string;
  batteryChargingEfficiency: string;
  pvSideEfficiency: string;
  wiringEfficiency: string;
  latitude: string;
  longitude: string;
  selectedInverterId: string;
  selectedBatteryId: string;
  selectedPanelId: string;
  selectedControllerId: string;
  seriesModules: string;
  parallelStrings: string;
  minimumOperatingTemperatureC: string;
  operatingTemperatureC: string;
};

export function buildEngineeringRequest(
  loads: readonly Load[],
  form: AdvancedSizingFormValues,
  projectId: string | undefined,
  localId: string,
  projectName: string,
  expectedVersion?: number,
) {
  const assumptions = {
    backupDurationHours: Number(form.backupDurationHours),
    batteryNominalVoltageV: Number(form.batteryNominalVoltageV),
    inverterEfficiency: Number(form.inverterEfficiency),
    outputDeratingFactor: Number(form.outputDeratingFactor),
    batteryDepthOfDischarge: Number(form.batteryDepthOfDischarge),
    batteryDischargeEfficiency: Number(
      form.batteryDischargeEfficiency,
    ),
    batteryChargingEfficiency: Number(
      form.batteryChargingEfficiency,
    ),
    pvSideEfficiency: Number(form.pvSideEfficiency),
    wiringEfficiency: Number(form.wiringEfficiency),
  };
  if (
    Object.values(assumptions).some(
      (value) => !Number.isFinite(value) || value <= 0,
    )
  ) {
    throw new Error('Enter every engineering assumption as a positive number.');
  }

  const hasLatitude = form.latitude.trim().length > 0;
  const hasLongitude = form.longitude.trim().length > 0;
  if (hasLatitude !== hasLongitude) {
    throw new Error('Enter both latitude and longitude, or leave both empty.');
  }
  const solarResourceRequest =
    hasLatitude && hasLongitude
      ? {
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
        }
      : undefined;
  if (
    solarResourceRequest &&
    (!Number.isFinite(solarResourceRequest.latitude) ||
      !Number.isFinite(solarResourceRequest.longitude))
  ) {
    throw new Error('Latitude and longitude must be finite numbers.');
  }
  const selectedInverterId = form.selectedInverterId || undefined;
  const selectedBatteryId = form.selectedBatteryId || undefined;
  const selectedPanelId = form.selectedPanelId || undefined;
  const selectedControllerId = form.selectedControllerId || undefined;
  const arrayConfiguration =
    form.seriesModules &&
    form.parallelStrings &&
    form.minimumOperatingTemperatureC &&
    form.operatingTemperatureC
      ? {
          seriesModules: Number(form.seriesModules),
          parallelStrings: Number(form.parallelStrings),
          minimumOperatingTemperatureC: Number(
            form.minimumOperatingTemperatureC,
          ),
          operatingTemperatureC: Number(
            form.operatingTemperatureC,
          ),
        }
      : undefined;
  if (
    arrayConfiguration &&
    (!Number.isInteger(arrayConfiguration.seriesModules) ||
      !Number.isInteger(arrayConfiguration.parallelStrings) ||
      arrayConfiguration.seriesModules < 1 ||
      arrayConfiguration.parallelStrings < 1 ||
      !Number.isFinite(
        arrayConfiguration.minimumOperatingTemperatureC,
      ) ||
      !Number.isFinite(arrayConfiguration.operatingTemperatureC))
  ) {
    throw new Error('Array configuration is invalid.');
  }

  return {
    projectId,
    localId,
    name: projectName
      ? `${projectName} — advanced sizing`
      : 'Advanced sizing',
    appliances: loads.map((load) => ({
      id: load.id,
      name: load.name,
      quantity: load.qty,
      unitWatts: load.watts,
      daytimeHours: load.daytimeHours,
      nighttimeHours: load.nighttimeHours,
      startingMultiplier: load.surge,
      includedInScenario: load.critical,
    })),
    assumptions,
    solarResourceRequest,
    selectedInverterId,
    selectedBatteryId,
    selectedPanelId,
    selectedControllerId,
    arrayConfiguration,
    expectedVersion,
  };
}
