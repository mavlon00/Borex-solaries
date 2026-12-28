import type {
  BatterySpecification,
  CompatibilityCheck,
  InverterSpecification,
  SolarControllerSpecification,
  SolarPanelSpecification,
} from './advanced-types.js';
import type { ValidationError } from './types.js';

function sourceErrors(
  source: { sourceName?: string; documentRevision?: string } | null,
): ValidationError[] {
  if (!source) {
    return [{ field: 'source', message: 'Official source is required' }];
  }
  const errors: ValidationError[] = [];
  if (!source.sourceName?.trim()) {
    errors.push({
      field: 'source.sourceName',
      message: 'sourceName is required',
    });
  }
  if (!source.documentRevision?.trim()) {
    errors.push({
      field: 'source.documentRevision',
      message: 'documentRevision is required',
    });
  }
  return errors;
}

function identityErrors(
  record: { manufacturer: string; model: string },
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!record.manufacturer.trim()) {
    errors.push({
      field: 'manufacturer',
      message: 'manufacturer is required',
    });
  }
  if (!record.model.trim()) {
    errors.push({ field: 'model', message: 'model is required' });
  }
  return errors;
}

function verifiedErrors(
  record: { verificationStatus: string },
): ValidationError[] {
  return record.verificationStatus === 'verified'
    ? []
    : [
        {
          field: 'verificationStatus',
          message:
            'A production recommendation requires verified specification status',
        },
      ];
}

export function validateInverterSpecification(
  inverter: InverterSpecification,
): ValidationError[] {
  const errors = [
    ...identityErrors(inverter),
    ...sourceErrors(inverter.source),
    ...verifiedErrors(inverter),
  ];
  const required = [
    ['continuousRealPowerW', inverter.continuousRealPowerW],
    ['continuousApparentPowerVa', inverter.continuousApparentPowerVa],
    ['surgePowerW', inverter.surgePowerW],
    ['surgeDurationSeconds', inverter.surgeDurationSeconds],
    ['acVoltageV', inverter.acVoltageV],
    ['acFrequencyHz', inverter.acFrequencyHz],
    ['batterySideContinuousPowerW', inverter.batterySideContinuousPowerW],
    ['batterySidePeakPowerW', inverter.batterySidePeakPowerW],
    ['batterySidePeakDurationSeconds', inverter.batterySidePeakDurationSeconds],
    ['batterySideMaximumCurrentA', inverter.batterySideMaximumCurrentA],
    ['chargeCurrentLimitA', inverter.chargeCurrentLimitA],
  ] as const;
  for (const [field, value] of required) {
    if (value === undefined || !Number.isFinite(value) || value <= 0) {
      errors.push({
        field,
        message: `${field} must be a finite positive number`,
      });
    }
  }
  if (
    inverter.ratedPowerFactor === undefined ||
    !Number.isFinite(inverter.ratedPowerFactor)
  ) {
    errors.push({
      field: 'ratedPowerFactor',
      message: 'ratedPowerFactor must be a finite number',
    });
  }
  if (
    inverter.conversionEfficiency === undefined ||
    !Number.isFinite(inverter.conversionEfficiency)
  ) {
    errors.push({
      field: 'conversionEfficiency',
      message: 'conversionEfficiency must be a finite number',
    });
  }
  if (
    inverter.ratedPowerFactor !== undefined &&
    (inverter.ratedPowerFactor <= 0 ||
      inverter.ratedPowerFactor > 1)
  ) {
    errors.push({
      field: 'ratedPowerFactor',
      message: 'ratedPowerFactor must be greater than 0 and no greater than 1',
    });
  }
  if (
    inverter.conversionEfficiency !== undefined &&
    (inverter.conversionEfficiency <= 0 ||
      inverter.conversionEfficiency > 1)
  ) {
    errors.push({
      field: 'conversionEfficiency',
      message:
        'conversionEfficiency must be greater than 0 and no greater than 1',
    });
  }
  if (!inverter.dcVoltageRangeV) {
    errors.push({
      field: 'dcVoltageRangeV',
      message: 'dcVoltageRangeV is required',
    });
  }
  if (!inverter.temperatureDerating) {
    errors.push({
      field: 'temperatureDerating',
      message: 'temperatureDerating is required',
    });
  }
  if (
    !inverter.supportedBatteryVoltagesV ||
    inverter.supportedBatteryVoltagesV.length === 0
  ) {
    errors.push({
      field: 'supportedBatteryVoltagesV',
      message: 'supportedBatteryVoltagesV is required',
    });
  }
  return errors;
}

export function validateBatterySpecification(
  battery: BatterySpecification,
): ValidationError[] {
  const errors = [
    ...identityErrors(battery),
    ...sourceErrors(battery.source),
    ...verifiedErrors(battery),
  ];
  const required = [
    ['nominalVoltageV', battery.nominalVoltageV],
    ['nominalCapacityAh', battery.nominalCapacityAh],
    ['nominalCapacityKwh', battery.nominalCapacityKwh],
    ['depthOfDischarge', battery.depthOfDischarge],
    ['continuousDischargeCurrentA', battery.continuousDischargeCurrentA],
    ['peakDischargeCurrentA', battery.peakDischargeCurrentA],
    ['peakDischargeDurationSeconds', battery.peakDischargeDurationSeconds],
    ['chargeCurrentLimitA', battery.chargeCurrentLimitA],
  ] as const;
  for (const [field, value] of required) {
    if (value === undefined || !Number.isFinite(value) || value <= 0) {
      errors.push({
        field,
        message: `${field} must be a finite positive number`,
      });
    }
  }
  if (
    battery.depthOfDischarge !== undefined &&
    (battery.depthOfDischarge <= 0 || battery.depthOfDischarge > 1)
  ) {
    errors.push({
      field: 'depthOfDischarge',
      message: 'depthOfDischarge must be greater than 0 and no greater than 1',
    });
  }
  if (!battery.operatingTemperatureC) {
    errors.push({
      field: 'operatingTemperatureC',
      message: 'operatingTemperatureC is required',
    });
  }
  return errors;
}

export function validatePanelSpecification(
  panel: SolarPanelSpecification,
): ValidationError[] {
  const errors = [
    ...identityErrors(panel),
    ...sourceErrors(panel.source),
    ...verifiedErrors(panel),
  ];
  const required = [
    ['ratedPowerW', panel.ratedPowerW],
    ['vocV', panel.vocV],
    ['vmpV', panel.vmpV],
    ['iscA', panel.iscA],
    ['impA', panel.impA],
    ['maximumSystemVoltageV', panel.maximumSystemVoltageV],
    ['temperatureCoefficientVocPercentPerC', panel.temperatureCoefficientVocPercentPerC],
    ['temperatureCoefficientPowerPercentPerC', panel.temperatureCoefficientPowerPercentPerC],
  ] as const;
  for (const [field, value] of required) {
    if (value === undefined || !Number.isFinite(value)) {
      errors.push({
        field,
        message: `${field} must be a finite number`,
      });
    }
  }
  if (
    panel.maximumSeriesFuseA !== undefined &&
    (!Number.isFinite(panel.maximumSeriesFuseA) ||
      panel.maximumSeriesFuseA <= 0)
  ) {
    errors.push({
      field: 'maximumSeriesFuseA',
      message: 'maximumSeriesFuseA must be a finite positive number',
    });
  }
  return errors;
}

export function validateControllerSpecification(
  controller: SolarControllerSpecification,
): ValidationError[] {
  const errors = [
    ...identityErrors(controller),
    ...sourceErrors(controller.source),
    ...verifiedErrors(controller),
  ];
  const required = [
    ['maximumPvVoltageV', controller.maximumPvVoltageV],
    ['maximumInputCurrentA', controller.maximumInputCurrentA],
    ['maximumPvInputPowerW', controller.maximumPvInputPowerW],
    ['maximumOutputChargingCurrentA', controller.maximumOutputChargingCurrentA],
    ['mpptChannelCount', controller.mpptChannelCount],
  ] as const;
  for (const [field, value] of required) {
    if (value === undefined || !Number.isFinite(value) || value <= 0) {
      errors.push({
        field,
        message: `${field} must be a finite positive number`,
      });
    }
  }
  if (!controller.mpptVoltageRangeV) {
    errors.push({
      field: 'mpptVoltageRangeV',
      message: 'mpptVoltageRangeV is required',
    });
  }
  if (
    !controller.supportedBatteryVoltageV ||
    controller.supportedBatteryVoltageV.length === 0
  ) {
    errors.push({
      field: 'supportedBatteryVoltageV',
      message: 'supportedBatteryVoltageV is required',
    });
  }
  return errors;
}

function unavailable(reason: string): CompatibilityCheck {
  return { status: 'UNAVAILABLE', reason, checks: [] };
}

export function checkInverterBatteryCompatibility(
  inverter: InverterSpecification,
  battery: BatterySpecification,
  requirements: {
    batterySideContinuousPowerW: number;
    batterySidePeakPowerW: number;
    requiredSurgeDurationSeconds: number | null;
    batteryNominalVoltageV: number;
    minimumContinuousRealPowerW?: number;
    minimumContinuousApparentPowerVa?: number | null;
    requiredSurgePowerW?: number;
    requiredBatteryUsableKwh?: number;
  },
): CompatibilityCheck {
  const errors = [
    ...validateInverterSpecification(inverter),
    ...validateBatterySpecification(battery),
  ];
  if (errors.length > 0) {
    return unavailable(
      `Specification validation failed: ${errors
        .map((error) => `${error.field}: ${error.message}`)
        .join('; ')}`,
    );
  }
  const checks: {
    name: string;
    status: 'PASS' | 'FAIL' | 'UNAVAILABLE';
    detail: string;
  }[] = [];
  const voltageSupported =
    inverter.supportedBatteryVoltagesV!.includes(
      requirements.batteryNominalVoltageV,
    ) &&
    battery.nominalVoltageV === requirements.batteryNominalVoltageV;
  checks.push({
    name: 'battery-voltage',
    status: voltageSupported ? 'PASS' : 'FAIL',
    detail: voltageSupported
      ? 'Battery nominal voltage is supported.'
      : 'Battery nominal voltage is not supported by the inverter.',
  });

  const continuousPower =
    battery.nominalVoltageV! * battery.continuousDischargeCurrentA!;
  checks.push({
    name: 'continuous-discharge-power',
    status:
      continuousPower >= requirements.batterySideContinuousPowerW
        ? 'PASS'
        : 'FAIL',
    detail: `Battery continuous power ${continuousPower} W; requirement ${requirements.batterySideContinuousPowerW} W.`,
  });

  const peakPower =
    battery.nominalVoltageV! * battery.peakDischargeCurrentA!;
  checks.push({
    name: 'peak-discharge-power',
    status:
      peakPower >= requirements.batterySidePeakPowerW ? 'PASS' : 'FAIL',
    detail: `Battery peak power ${peakPower} W; requirement ${requirements.batterySidePeakPowerW} W.`,
  });

  const peakDurationSupported =
    requirements.requiredSurgeDurationSeconds !== null
      ? battery.peakDischargeDurationSeconds! >=
        requirements.requiredSurgeDurationSeconds
      : null;
  checks.push({
    name: 'peak-duration',
    status:
      peakDurationSupported === null
        ? 'UNAVAILABLE'
        : peakDurationSupported
          ? 'PASS'
          : 'FAIL',
    detail:
      requirements.requiredSurgeDurationSeconds === null
        ? 'Required surge duration is unavailable.'
        : `Battery peak duration ${battery.peakDischargeDurationSeconds} s; requirement ${requirements.requiredSurgeDurationSeconds} s.`,
  });

  const chargeLimitSupported =
    inverter.chargeCurrentLimitA! >= battery.chargeCurrentLimitA!;
  checks.push({
    name: 'charge-current',
    status: chargeLimitSupported ? 'PASS' : 'FAIL',
    detail: chargeLimitSupported
      ? 'Inverter charge-current limit supports the battery.'
      : 'Inverter charge-current limit is below the battery limit.',
  });

  if (requirements.minimumContinuousRealPowerW !== undefined) {
    checks.push({
      name: 'inverter-continuous-real-power',
      status:
        inverter.continuousRealPowerW! >=
        requirements.minimumContinuousRealPowerW
          ? 'PASS'
          : 'FAIL',
      detail: `Inverter continuous real power ${inverter.continuousRealPowerW} W; requirement ${requirements.minimumContinuousRealPowerW} W.`,
    });
  }

  if (
    requirements.minimumContinuousApparentPowerVa !== undefined &&
    requirements.minimumContinuousApparentPowerVa !== null
  ) {
    checks.push({
      name: 'inverter-continuous-apparent-power',
      status:
        inverter.continuousApparentPowerVa! >=
        requirements.minimumContinuousApparentPowerVa
          ? 'PASS'
          : 'FAIL',
      detail: `Inverter continuous apparent power ${inverter.continuousApparentPowerVa} VA; requirement ${requirements.minimumContinuousApparentPowerVa} VA.`,
    });
  }

  if (requirements.requiredSurgePowerW !== undefined) {
    checks.push({
      name: 'inverter-surge-power',
      status:
        inverter.surgePowerW! >= requirements.requiredSurgePowerW
          ? 'PASS'
          : 'FAIL',
      detail: `Inverter surge power ${inverter.surgePowerW} W; requirement ${requirements.requiredSurgePowerW} W.`,
    });
  }

  if (requirements.requiredSurgeDurationSeconds !== null) {
    checks.push({
      name: 'inverter-surge-duration',
      status:
        inverter.surgeDurationSeconds! >=
        requirements.requiredSurgeDurationSeconds
          ? 'PASS'
          : 'FAIL',
      detail: `Inverter surge duration ${inverter.surgeDurationSeconds} s; requirement ${requirements.requiredSurgeDurationSeconds} s.`,
    });
  }

  if (requirements.requiredBatteryUsableKwh !== undefined) {
    const batteryUsableKwh =
      battery.nominalCapacityKwh! * battery.depthOfDischarge!;
    checks.push({
      name: 'battery-usable-capacity',
      status:
        batteryUsableKwh >= requirements.requiredBatteryUsableKwh
          ? 'PASS'
          : 'FAIL',
      detail: `Battery usable capacity ${batteryUsableKwh} kWh; requirement ${requirements.requiredBatteryUsableKwh} kWh.`,
    });
  }

  const status = checks.some((check) => check.status === 'FAIL')
    ? 'FAIL'
    : checks.some((check) => check.status === 'UNAVAILABLE')
      ? 'UNAVAILABLE'
      : 'PASS';
  return { status, checks };
}

export function checkPanelControllerCompatibility(
  panel: SolarPanelSpecification,
  controller: SolarControllerSpecification,
  configuration: {
    seriesModules: number;
    parallelStrings: number;
    minimumOperatingTemperatureC: number;
    operatingTemperatureC: number;
    batteryNominalVoltageV?: number;
  },
): CompatibilityCheck {
  const errors = [
    ...validatePanelSpecification(panel),
    ...validateControllerSpecification(controller),
  ];
  if (errors.length > 0) {
    return unavailable(
      `Specification validation failed: ${errors
        .map((error) => `${error.field}: ${error.message}`)
        .join('; ')}`,
    );
  }
  if (
    configuration.seriesModules <= 0 ||
    configuration.parallelStrings <= 0 ||
    !Number.isFinite(configuration.seriesModules) ||
    !Number.isFinite(configuration.parallelStrings) ||
    !Number.isFinite(configuration.minimumOperatingTemperatureC) ||
    !Number.isFinite(configuration.operatingTemperatureC)
  ) {
    return unavailable('Array configuration values must be finite and positive.');
  }

  const temperatureAdjustment =
    (configuration.minimumOperatingTemperatureC - 25) / 100;
  const vocAtMinimumTemperature =
    panel.vocV! *
    (1 +
      panel.temperatureCoefficientVocPercentPerC! *
        temperatureAdjustment);
  const arrayVoc =
    vocAtMinimumTemperature * configuration.seriesModules;
  const vmpAtOperatingTemperature =
    panel.vmpV! *
    (1 +
      panel.temperatureCoefficientPowerPercentPerC! *
        ((configuration.operatingTemperatureC - 25) / 100));
  const arrayVmp =
    vmpAtOperatingTemperature * configuration.seriesModules;
  const arrayCurrent =
    panel.impA! * configuration.parallelStrings;
  const arrayPower =
    panel.ratedPowerW! *
    configuration.seriesModules *
    configuration.parallelStrings;

  const checks: {
    name: string;
    status: 'PASS' | 'FAIL' | 'UNAVAILABLE';
    detail: string;
  }[] = [
    {
      name: 'array-voc',
      status:
        arrayVoc <= controller.maximumPvVoltageV! &&
        arrayVoc <= panel.maximumSystemVoltageV!
          ? 'PASS'
          : 'FAIL',
      detail: `Array Voc ${arrayVoc} V; controller maximum ${controller.maximumPvVoltageV} V.`,
    },
    {
      name: 'array-vmp',
      status:
        arrayVmp >= controller.mpptVoltageRangeV!.minimum &&
        arrayVmp <= controller.mpptVoltageRangeV!.maximum
          ? 'PASS'
          : 'FAIL',
      detail: `Array Vmp ${arrayVmp} V; MPPT range ${controller.mpptVoltageRangeV!.minimum}-${controller.mpptVoltageRangeV!.maximum} V.`,
    },
    {
      name: 'array-current',
      status:
        arrayCurrent <= controller.maximumInputCurrentA!
          ? 'PASS'
          : 'FAIL',
      detail: `Array current ${arrayCurrent} A; controller maximum ${controller.maximumInputCurrentA} A.`,
    },
    {
      name: 'array-isc',
      status:
        panel.iscA! * configuration.parallelStrings <=
        controller.maximumInputCurrentA!
          ? 'PASS'
          : 'FAIL',
      detail: `Array Isc ${panel.iscA! * configuration.parallelStrings} A; controller maximum ${controller.maximumInputCurrentA} A.`,
    },
    ...(panel.maximumSeriesFuseA !== undefined
      ? [{
          name: 'parallel-string-fuse',
          status:
            panel.iscA! * configuration.parallelStrings <=
            panel.maximumSeriesFuseA!
              ? 'PASS'
              : 'FAIL',
          detail: `Parallel-string Isc ${panel.iscA! * configuration.parallelStrings} A; panel fuse limit ${panel.maximumSeriesFuseA} A.`,
        } as const]
      : []),
    {
      name: 'array-power',
      status:
        arrayPower <= controller.maximumPvInputPowerW!
          ? 'PASS'
          : 'FAIL',
      detail: `Array power ${arrayPower} W; controller maximum ${controller.maximumPvInputPowerW} W.`,
    },
  ];

  if (configuration.batteryNominalVoltageV !== undefined) {
    const supported = controller.supportedBatteryVoltageV!.includes(
      configuration.batteryNominalVoltageV,
    );
    checks.push({
      name: 'controller-battery-voltage',
      status: supported ? 'PASS' : 'FAIL',
      detail: supported
        ? `Controller supports ${configuration.batteryNominalVoltageV} V battery bank.`
        : `Controller does not support ${configuration.batteryNominalVoltageV} V battery bank.`,
    });
  }

  const status = checks.some((check) => check.status === 'FAIL')
    ? 'FAIL'
    : 'PASS';
  return { status, checks };
}
