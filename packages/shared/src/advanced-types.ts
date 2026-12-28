import type { ApplianceInput } from './types.js';

export const ADVANCED_METHODOLOGY_VERSION = '3.0.0-draft';
export const ENGINEERING_CATALOGUE_VERSION = 'phase3-empty-1';

export type VerificationStatus =
  | 'verified'
  | 'provisional'
  | 'missing'
  | 'rejected'
  | 'expired';
export type CompatibilityStatus = 'PASS' | 'FAIL' | 'UNAVAILABLE';
export type AdvancedResultStatus = 'complete' | 'unavailable';
export type RecommendationEligibility =
  | 'MATHEMATICALLY_VALID'
  | 'ENGINEERING_DATA_INCOMPLETE'
  | 'COMPATIBILITY_FAILED'
  | 'SOLAR_RESOURCE_UNAVAILABLE'
  | 'PROVISIONAL'
  | 'PRODUCTION_ELIGIBLE';

export type SourceReference = {
  sourceName: string;
  sourceUrl?: string;
  documentTitle?: string;
  documentRevision?: string;
  publicationDate?: string;
  accessedAt?: string;
  geographicCoverage?: string;
  limitations: string;
};

export type ComponentSpecificationBase = {
  id: string;
  manufacturer: string;
  model: string;
  regionalVariant?: string;
  source: SourceReference | null;
  verificationStatus: VerificationStatus;
  reviewMetadata?: {
    reviewer?: string;
    reviewedAt?: string;
  };
};

export type InverterSpecification = ComponentSpecificationBase & {
  continuousRealPowerW?: number;
  continuousApparentPowerVa?: number;
  ratedPowerFactor?: number;
  conversionEfficiency?: number;
  surgePowerW?: number;
  surgeDurationSeconds?: number;
  acVoltageV?: number;
  acFrequencyHz?: number;
  dcVoltageRangeV?: { minimum: number; maximum: number };
  temperatureDerating?: {
    minimumTemperatureC: number;
    maximumTemperatureC: number;
    deratingFactor: number;
  };
  batterySideContinuousPowerW?: number;
  batterySidePeakPowerW?: number;
  batterySidePeakDurationSeconds?: number;
  batterySideMaximumCurrentA?: number;
  chargeCurrentLimitA?: number;
  supportedBatteryVoltagesV?: readonly number[];
  mpptVoltageRangeV?: { minimum: number; maximum: number };
  mpptCurrentLimitA?: number;
  maximumPvInputPowerW?: number;
  communicationRequirements?: readonly string[];
};

export type BatterySpecification = ComponentSpecificationBase & {
  nominalVoltageV?: number;
  nominalCapacityAh?: number;
  nominalCapacityKwh?: number;
  depthOfDischarge?: number;
  continuousDischargeCurrentA?: number;
  peakDischargeCurrentA?: number;
  peakDischargeDurationSeconds?: number;
  chargeCurrentLimitA?: number;
  bmsCharacteristics?: readonly string[];
  operatingTemperatureC?: { minimum: number; maximum: number };
  seriesParallelRestrictions?: readonly string[];
  supportedInverterIds?: readonly string[];
  communicationRequirements?: readonly string[];
};

export type SolarPanelSpecification = ComponentSpecificationBase & {
  ratedPowerW?: number;
  vocV?: number;
  vmpV?: number;
  iscA?: number;
  impA?: number;
  maximumSystemVoltageV?: number;
  temperatureCoefficientVocPercentPerC?: number;
  temperatureCoefficientPowerPercentPerC?: number;
  temperatureCoefficientIscPercentPerC?: number;
  maximumSeriesFuseA?: number;
  mechanicalAndElectricalLimitations?: readonly string[];
};

export type SolarControllerSpecification = ComponentSpecificationBase & {
  supportedBatteryVoltageV?: readonly number[];
  mpptVoltageRangeV?: { minimum: number; maximum: number };
  maximumPvVoltageV?: number;
  maximumInputCurrentA?: number;
  maximumPvInputPowerW?: number;
  maximumOutputChargingCurrentA?: number;
  mpptChannelCount?: number;
  channelLimits?: readonly {
    maximumVoltageV: number;
    maximumCurrentA: number;
    maximumPowerW: number;
  }[];
  temperatureDerating?: {
    minimumTemperatureC: number;
    maximumTemperatureC: number;
    deratingFactor: number;
  };
  supportedBatteryChemistries?: readonly string[];
  communicationRequirements?: readonly string[];
};

export type EngineeringCatalogue = {
  version: string;
  inverters: readonly InverterSpecification[];
  batteries: readonly BatterySpecification[];
  panels: readonly SolarPanelSpecification[];
  controllers: readonly SolarControllerSpecification[];
};

export type AdvancedApplianceInput = ApplianceInput & {
  startingDurationSeconds?: number;
};

export type SolarResourceOutputBoundary =
  | 'panel-dc'
  | 'pv-array-before-inverter'
  | 'ac-after-inverter';

export type SolarResourceInput = {
  provider: string;
  source: SourceReference;
  datasetVersion: string;
  retrievedAt: string;
  latitude: number;
  longitude: number;
  outputBoundary: SolarResourceOutputBoundary;
  dailyYieldKwhPerKwp: number;
  includedLosses: readonly string[];
  excludedLosses: readonly string[];
  monthly?: readonly {
    month: number;
    dailyYieldKwh: number;
    monthlyYieldKwh: number;
    dailyIrradiationKwhPerM2: number;
    monthlyIrradiationKwhPerM2: number;
  }[];
  providerMetadata?: {
    apiVersion: string;
    radiationDatabase: string;
    pvTechnology: string;
    mountingPlace: string;
    systemLossPercent: number;
    angleDegrees: number;
    aspectDegrees: number;
    optimalInclination: boolean;
  };
};

export type AdvancedEngineeringAssumptions = {
  backupDurationHours: number;
  batteryNominalVoltageV: number;
  inverterEfficiency: number;
  outputDeratingFactor: number;
  batteryDepthOfDischarge: number;
  batteryDischargeEfficiency: number;
  batteryChargingEfficiency: number;
  pvSideEfficiency: number;
  wiringEfficiency: number;
};

export type AdvancedEngineeringInput = {
  appliances: readonly AdvancedApplianceInput[];
  assumptions: AdvancedEngineeringAssumptions;
  selectedInverterId?: string;
  selectedBatteryId?: string;
  selectedPanelId?: string;
  selectedControllerId?: string;
  solarResource?: SolarResourceInput;
  batteryTopology?: {
    seriesModules: number;
    parallelStrings: number;
  };
  arrayConfiguration?: {
    seriesModules: number;
    parallelStrings: number;
    minimumOperatingTemperatureC: number;
    operatingTemperatureC: number;
  };
  methodologyApproved?: boolean;
};

export type CompatibilityCheck = {
  status: CompatibilityStatus;
  reason?: string;
  checks: readonly {
    name: string;
    status: CompatibilityStatus;
    detail: string;
  }[];
};

export type AdvancedEngineeringResult = {
  status: AdvancedResultStatus;
  eligibility: RecommendationEligibility;
  eligibilityReason: string;
  methodologyVersion: typeof ADVANCED_METHODOLOGY_VERSION;
  catalogueVersion: string;
  calculatedAt: string;
  requirements: {
    inverter: {
      minimumContinuousRealPowerW: number;
      minimumContinuousApparentPowerVa: number | null;
      requiredSurgePowerW: number;
      requiredSurgeDurationSeconds: number | null;
      batterySideContinuousPowerW: number;
      batterySidePeakPowerW: number;
      batterySideContinuousCurrentA: number;
      batterySidePeakCurrentA: number;
    };
    battery: {
      acBackupEnergyKwh: number;
      dcEnergyAfterInverterKwh: number;
      batteryEnergyAfterDischargeKwh: number;
      nominalCapacityKwh: number;
      usableCapacityKwh: number;
      nominalCapacityAh: number;
      estimatedBackupHours: number;
      continuousDischargePowerW: number;
      peakDischargePowerW: number;
    };
    pv: {
      status: AdvancedResultStatus;
      acDaytimeDemandKwh: number;
      acNighttimeDemandKwh: number;
      requiredPvEnergyKwh: number | null;
      requiredPvCapacityKwp: number | null;
      panelCount: number | null;
      installedCapacityKwp: number | null;
      estimatedDailyGenerationKwh: number | null;
    };
  };
  compatibility: {
    inverterBattery: CompatibilityCheck;
    panelController: CompatibilityCheck;
  };
  selectedComponents: {
    inverterId: string | null;
    batteryId: string | null;
    panelId: string | null;
    controllerId: string | null;
  };
  componentSnapshots: readonly {
    id: string;
    category: 'inverter' | 'battery' | 'panel' | 'controller';
    manufacturer: string;
    model: string;
    verificationStatus: VerificationStatus;
    specification: Record<string, unknown>;
    source: SourceReference | null;
  }[];
  assumptions: AdvancedEngineeringAssumptions;
  warnings: readonly string[];
  missingData: readonly string[];
  traceability: {
    sourceReferences: readonly SourceReference[];
    solarResourceReference: string | null;
  };
};
