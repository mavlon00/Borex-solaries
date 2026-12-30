export type PvEnergyEstimate = {
  nominalKwh: number;
  estimatedKwh: number;
};

export function estimatePvEnergy(
  pvCapacityKwp: number,
  peakSunHours: number,
  lossFraction: number,
): PvEnergyEstimate {
  if (
    !Number.isFinite(pvCapacityKwp) ||
    !Number.isFinite(peakSunHours) ||
    !Number.isFinite(lossFraction) ||
    pvCapacityKwp <= 0 ||
    peakSunHours < 0 ||
    lossFraction < 0 ||
    lossFraction >= 1
  ) {
    throw new RangeError('Enter a positive PV capacity, valid sun hours, and losses below 100%.');
  }
  const nominalKwh = pvCapacityKwp * peakSunHours;
  return { nominalKwh, estimatedKwh: nominalKwh * (1 - lossFraction) };
}

export type BatteryEnergyEstimate = {
  nominalKwh: number;
  usableKwh: number;
};

export function estimateBatteryEnergy(
  nominalVoltage: number,
  capacityAh: number,
  depthOfDischarge: number,
  dischargeEfficiency: number,
): BatteryEnergyEstimate {
  if (
    !Number.isFinite(nominalVoltage) ||
    !Number.isFinite(capacityAh) ||
    !Number.isFinite(depthOfDischarge) ||
    !Number.isFinite(dischargeEfficiency) ||
    nominalVoltage <= 0 ||
    capacityAh <= 0 ||
    depthOfDischarge <= 0 ||
    depthOfDischarge > 1 ||
    dischargeEfficiency <= 0 ||
    dischargeEfficiency > 1
  ) {
    throw new RangeError('Enter positive voltage and capacity with efficiency and depth of discharge from 0 to 100%.');
  }
  const nominalKwh = (nominalVoltage * capacityAh) / 1000;
  return {
    nominalKwh,
    usableKwh: nominalKwh * depthOfDischarge * dischargeEfficiency,
  };
}

export type InverterSurgeEstimate = {
  runningWatts: number;
  startingWatts: number;
  runningLoadFits: boolean;
  startingLoadFits: boolean;
};

export function estimateInverterSurge(
  motorRunningWatts: number,
  motorStartingWatts: number,
  otherSimultaneousWatts: number,
  inverterContinuousWatts: number,
  inverterSurgeWatts: number,
): InverterSurgeEstimate {
  const values = [
    motorRunningWatts,
    motorStartingWatts,
    otherSimultaneousWatts,
    inverterContinuousWatts,
    inverterSurgeWatts,
  ];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new RangeError('Enter non-negative equipment and inverter power ratings.');
  }
  const runningWatts = motorRunningWatts + otherSimultaneousWatts;
  const startingWatts = motorStartingWatts + otherSimultaneousWatts;
  return {
    runningWatts,
    startingWatts,
    runningLoadFits: runningWatts <= inverterContinuousWatts,
    startingLoadFits: startingWatts <= inverterSurgeWatts,
  };
}
