export const METHODOLOGY_VERSION = '1.0.0';

export type ValidationError = {
  field: string;
  message: string;
};

export type ApplianceInput = {
  id: string;
  name: string;
  quantity: number;
  unitWatts: number;
  daytimeHours: number;
  nighttimeHours: number;
  powerFactor?: number;
  startingMultiplier?: number;
  includedInScenario?: boolean;
  demandFactor?: number;
};

export type LoadResult = {
  methodologyVersion: typeof METHODOLOGY_VERSION;
  connectedLoadW: number;
  simultaneousLoadW: number;
  dailyEnergyKwh: number;
  daytimeEnergyKwh: number;
  nighttimeEnergyKwh: number;
};

export type SurgeResult = {
  requiredSurgePowerW: number;
  scenario: 'highest-rated-single-appliance';
};

export type InverterParameters = {
  outputDeratingFactor: number;
  inverterEfficiency?: number;
  inverterRatedPowerFactor?: number;
};

export type InverterResult = {
  minimumContinuousRealPowerW: number;
  minimumContinuousApparentPowerVA: number;
  requiredSurgePowerW: number;
};

export type BatteryParameters = {
  inverterEfficiency: number;
  depthOfDischarge: number;
  dischargeEfficiency: number;
  nominalVoltageV: number;
  maxContinuousDischargeCurrentA: number;
};

export type BatteryResult = {
  nominalCapacityKwh: number;
  usableCapacityKwh: number;
  nominalCapacityAh: number;
  estimatedBackupHours: number;
  maximumContinuousDischargePowerW: number;
};

export type SolarResource =
  | { type: 'yield'; dailyYieldKwhPerKwp: number }
  | { type: 'psh'; peakSunHours: number; performanceRatio: number };

export type SolarParameters = {
  resource: SolarResource;
  batteryRoundTripEfficiency: number;
  panelWattageW: number;
};

export type SolarResult = {
  requiredPvEnergyKwh: number;
  requiredCapacityKwp: number;
  panelCount: number;
  installedCapacityKwp: number;
  estimatedDailyGenerationKwh: number;
};
