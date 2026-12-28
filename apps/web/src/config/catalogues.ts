import type {
  ApplianceCatalogueDefinition,
  InverterCatalogueDefinition,
  LithiumBatteryCatalogueDefinition,
  SolarPanelCatalogueDefinition,
  SolarResourceConfiguration,
  LossAccountingBoundary,
  EngineeringConfiguration,
} from './types';

const legacySource = (name: string): import('./types').SourceReference => ({
  name,
  documentVersion: 'Current Borex UI preset',
  limitations: 'Legacy UI value; not manufacturer-verified and not approved for engineering recommendations.',
});

export const applianceCatalogue: readonly ApplianceCatalogueDefinition[] = [
  { id: 'ac-1hp', name: 'AC 1 HP', category: 'Cooling', defaultWattageW: 900, wattageEditable: true, startingMultiplier: 2.5, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'ac-15hp', name: 'AC 1.5 HP', category: 'Cooling', defaultWattageW: 1300, wattageEditable: true, startingMultiplier: 2.5, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'ac-2hp', name: 'AC 2 HP', category: 'Cooling', defaultWattageW: 1800, wattageEditable: true, startingMultiplier: 2.5, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'refrigerator', name: 'Refrigerator', category: 'Kitchen', defaultWattageW: 180, wattageEditable: true, startingMultiplier: 3, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'freezer', name: 'Freezer', category: 'Kitchen', defaultWattageW: 250, wattageEditable: true, startingMultiplier: 3, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'tv', name: 'TV', category: 'Entertainment', defaultWattageW: 120, wattageEditable: true, startingMultiplier: 1, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'ceiling-fan', name: 'Ceiling Fan', category: 'Cooling', defaultWattageW: 75, wattageEditable: true, startingMultiplier: 1, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'standing-fan', name: 'Standing Fan', category: 'Cooling', defaultWattageW: 80, wattageEditable: true, startingMultiplier: 1, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'led-light', name: 'LED Light', category: 'Lighting', defaultWattageW: 12, wattageEditable: true, startingMultiplier: 1, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'water-pump', name: 'Water Pump', category: 'Water Systems', aliases: ['Pump', 'Borehole pump'], defaultWattageW: 750, wattageEditable: true, startingMultiplier: 2.5, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'decoder', name: 'Decoder', category: 'Entertainment', defaultWattageW: 20, wattageEditable: true, startingMultiplier: 1, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
  { id: 'laptop', name: 'Laptop', category: 'Office Equipment', aliases: ['Notebook computer'], defaultWattageW: 65, wattageEditable: true, startingMultiplier: 1, status: 'provisional', source: legacySource('Legacy Borex UI appliance preset') },
];

export const inverterCatalogue: readonly InverterCatalogueDefinition[] = [
  {
    id: 'victron-multiplus-ii-48-5000-70-50',
    manufacturer: 'Victron Energy',
    model: 'MultiPlus-II 48/5000/70-50',
    continuousRealPowerKw: 4,
    apparentPowerKva: 5,
    surgePowerW: 9000,
    efficiency: 0.95,
    dcInputVoltageV: 48,
    dcInputVoltageRangeV: { minimum: 38, maximum: 66 },
    chargeCurrentLimitA: 70,
    supportedBatteryVoltagesV: [48],
    mpptVoltageRangeV: undefined,
    mpptCurrentLimitA: undefined,
    status: 'provisional',
    source: {
      name: 'Victron MultiPlus-II 230 V datasheet',
      url: 'https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-II-inverter-charger-EN-.pdf',
      documentVersion: 'PDF metadata: ModDate 2026-06-23 14:13:25 WAT; 2 pages',
      accessedAt: '2026-12-24',
      geographicCoverage: '230 V inverter family datasheet; exact Nigeria/regional approval remains to be confirmed',
      limitations: 'Peak duration, rated power factor, derating duration, supported battery compatibility, and external-MPPT requirements remain missing. The datasheet shown is a 230 V regional product family datasheet, not an engineering approval.',
    },
  },
];
export const lithiumBatteryCatalogue: readonly LithiumBatteryCatalogueDefinition[] = [];
export const solarPanelCatalogue: readonly SolarPanelCatalogueDefinition[] = [];

export const nigerianSolarResourceConfiguration: SolarResourceConfiguration = {
  authoritativeSources: [
    {
      name: 'Global Solar Atlas',
      url: 'https://globalsolaratlas.info/',
      limitations: 'No Nigerian dataset value is stored until a location, dataset version, and boundary are approved.',
    },
    {
      name: 'EU Joint Research Centre PVGIS',
      url: 'https://re.jrc.ec.europa.eu/pvg_tools/',
      limitations: 'No regional value is stored until coordinates, database, system assumptions, and output boundary are selected.',
    },
    {
      name: 'NASA Prediction of Worldwide Energy Resources (POWER)',
      url: 'https://power.larc.nasa.gov/',
      limitations: 'Satellite-derived data requires documented use and validation before engineering use.',
    },
  ],
  records: [],
  fallback: null,
};

export const lossAccountingConfiguration: LossAccountingBoundary = {
  systemBoundary: null,
  status: 'unverified',
  source: null,
};

export const engineeringConfiguration: EngineeringConfiguration = {
  methodologyVersion: '1.0.0',
  verified: {
    appliances: [],
    inverters: [],
    batteries: [],
    panels: [],
    solarResources: [],
  },
  provisional: {
    appliances: applianceCatalogue,
    inverters: inverterCatalogue,
  },
  userAdjustable: {
    applianceWattage: true,
  },
  missing: {
    inverterSpecifications: true,
    batterySpecifications: true,
    panelSpecifications: true,
    nigerianSolarResourceRecords: true,
    lossAccountingBoundary: true,
  },
};
