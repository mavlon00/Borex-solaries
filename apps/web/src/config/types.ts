export type SourceConfidence = 'verified' | 'provisional' | 'unverified';

export type SourceReference = {
  name: string;
  url?: string;
  documentVersion?: string;
  accessedAt?: string;
  geographicCoverage?: string;
  limitations: string;
};

export type ParameterStatus =
  | { status: 'verified'; source: SourceReference }
  | { status: 'provisional'; source: SourceReference; reviewRequired: true }
  | { status: 'missing'; reason: string };

export type ValidationError = {
  field: string;
  message: string;
};

export type ApplianceCatalogueDefinition = {
  id: string;
  name: string;
  category: string;
  aliases?: readonly string[];
  model?: string;
  defaultWattageW: number;
  wattageEditable: true;
  powerFactor?: number;
  startingMultiplier?: number;
  status: SourceConfidence;
  source: SourceReference;
};

export type InverterCatalogueDefinition = {
  id: string;
  manufacturer: string | null;
  model: string | null;
  continuousRealPowerKw?: number;
  apparentPowerKva?: number;
  ratedPowerFactor?: number;
  surgePowerW?: number;
  surgeDurationSeconds?: number;
  efficiency?: number;
  dcInputVoltageV?: number;
  dcInputVoltageRangeV?: { minimum: number; maximum: number };
  chargeCurrentLimitA?: number;
  peakPowerDurationSeconds?: number;
  mpptVoltageRangeV?: { minimum: number; maximum: number };
  mpptCurrentLimitA?: number;
  supportedBatteryVoltagesV: number[];
  status: SourceConfidence;
  source: SourceReference | null;
};

export type LithiumBatteryCatalogueDefinition = {
  id: string;
  manufacturer: string | null;
  model: string | null;
  nominalVoltageV?: number;
  nominalCapacityKwh?: number;
  depthOfDischarge?: number;
  continuousDischargeCurrentA?: number;
  peakDischargeCurrentA?: number;
  peakDischargeDurationSeconds?: number;
  chargeCurrentLimitA?: number;
  bmsCharacteristics?: string[];
  supportedInverterIds: string[];
  status: SourceConfidence;
  source: SourceReference | null;
};

export type SolarPanelCatalogueDefinition = {
  id: string;
  manufacturer: string | null;
  model: string | null;
  ratedWattageW?: number;
  vocV?: number;
  vmpV?: number;
  iscA?: number;
  impA?: number;
  temperatureCoefficientVocPercentPerC?: number;
  temperatureCoefficientPowerPercentPerC?: number;
  status: SourceConfidence;
  source: SourceReference | null;
};

export type SolarResourceRecord =
  | {
      type: 'daily-yield';
      location: string;
      dailyYieldKwhPerKwp: number;
      datasetVersion: string;
      source: SourceReference;
      status: SourceConfidence;
    }
  | {
      type: 'psh-fallback';
      location: string;
      peakSunHours: number;
      performanceRatio: number;
      datasetVersion: string;
      source: SourceReference;
      status: SourceConfidence;
    };

export type SolarResourceConfiguration = {
  authoritativeSources: SourceReference[];
  records: SolarResourceRecord[];
  fallback: null;
};

export type LossAccountingBoundary = {
  systemBoundary: 'pv-array-output-to-ac-load' | null;
  inverterEfficiency?: number;
  batteryChargingEfficiency?: number;
  batteryDischargeEfficiency?: number;
  batteryRoundTripEfficiency?: number;
  wiringLossRatio?: number;
  shadingLossRatio?: number;
  soilingLossRatio?: number;
  temperatureLossRatio?: number;
  status: SourceConfidence;
  source: SourceReference | null;
};

export type EngineeringConfiguration = {
  methodologyVersion: '1.0.0';
  verified: {
    appliances: readonly ApplianceCatalogueDefinition[];
    inverters: readonly InverterCatalogueDefinition[];
    batteries: readonly LithiumBatteryCatalogueDefinition[];
    panels: readonly SolarPanelCatalogueDefinition[];
    solarResources: readonly SolarResourceRecord[];
  };
  provisional: {
    appliances: readonly ApplianceCatalogueDefinition[];
    inverters: readonly InverterCatalogueDefinition[];
  };
  userAdjustable: {
    applianceWattage: true;
  };
  missing: {
    inverterSpecifications: true;
    batterySpecifications: true;
    panelSpecifications: true;
    nigerianSolarResourceRecords: true;
    lossAccountingBoundary: true;
  };
};

