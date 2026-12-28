import type { AdvancedEngineeringResult } from '../../../../packages/shared/src';

export type CatalogueComponent = {
  id: string;
  category: 'INVERTER' | 'BATTERY' | 'PANEL' | 'CONTROLLER';
  modelKey: string;
  manufacturer: string;
  model: string;
  regionalVariant?: string;
  specification: Record<string, unknown>;
  fieldSources: Record<string, unknown>;
  sourceReferences: {
    sources?: {
      sourceName?: string;
      sourceUrl?: string;
      documentTitle?: string;
      documentRevision?: string;
      publicationDate?: string;
      accessedAt?: string;
      limitations?: string;
    }[];
  };
  limitations: Record<string, unknown>;
  verificationStatus:
    | 'VERIFIED'
    | 'PROVISIONAL'
    | 'MISSING'
    | 'REJECTED'
    | 'EXPIRED';
  verificationDate?: string;
  reviewer?: string;
  catalogueVersion: string;
  effectiveFrom: string;
  deprecatedAt?: string;
};

export type EngineeringCatalogueResponse = {
  version: string;
  components: CatalogueComponent[];
};

export type EngineeringCalculationResponse = {
  id: string;
  projectId: string | null;
  localId: string;
  name: string;
  inputs: {
    appliances: readonly {
      id: string;
      name: string;
      quantity: number;
      unitWatts: number;
      daytimeHours: number;
      nighttimeHours: number;
      powerFactor?: number;
      startingMultiplier?: number;
      startingDurationSeconds?: number;
      includedInScenario?: boolean;
      demandFactor?: number;
    }[];
    assumptions: {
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
    selectedInverterId: string | null;
    selectedBatteryId: string | null;
    selectedPanelId: string | null;
    selectedControllerId: string | null;
    arrayConfiguration: {
      seriesModules: number;
      parallelStrings: number;
      minimumOperatingTemperatureC: number;
      operatingTemperatureC: number;
    } | null;
    solarResourceRequest: {
      latitude: number;
      longitude: number;
    } | null;
  };

  result: AdvancedEngineeringResult;
  methodologyVersion: string;
  catalogueVersion: string;
  solarResourceReference: string | null;
  status: 'complete' | 'unavailable';
  version: number;
  createdAt: string;
  updatedAt: string;
};
