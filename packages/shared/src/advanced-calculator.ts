import { calculateHighestSingleApplianceSurge } from './load-calculator.js';
import { calculateLoadSummary } from './load-calculator.js';
import type { ApplianceInput } from './types.js';
import type {
  AdvancedEngineeringInput,
  AdvancedResultStatus,
  AdvancedEngineeringResult,
  CompatibilityCheck,
  EngineeringCatalogue,
  SolarResourceInput,
  SourceReference,
} from './advanced-types.js';
import {
  ADVANCED_METHODOLOGY_VERSION,
  ENGINEERING_CATALOGUE_VERSION,
} from './advanced-types.js';
import {
  validateAdvancedEngineeringInput,
  validateSolarResource,
} from './advanced-validation.js';
import {
  checkInverterBatteryCompatibility,
  checkPanelControllerCompatibility,
} from './advanced-compatibility.js';

function unavailable(reason: string): CompatibilityCheck {
  return {
    status: 'UNAVAILABLE',
    reason,
    checks: [],
  };
}

function calculatePv(
  resource: SolarResourceInput,
  assumptions: AdvancedEngineeringInput['assumptions'],
  daytimeEnergyKwh: number,
  nighttimeEnergyKwh: number,
): {
  requiredPvEnergyKwh: number;
  requiredPvCapacityKwp: number;
  lossApplications: readonly string[];
} {
  const included = new Set(resource.includedLosses);
  const lossApplications: string[] = [];
  let daytimePvEnergyKwh = daytimeEnergyKwh;
  let nighttimePvEnergyKwh = nighttimeEnergyKwh;

  if (resource.outputBoundary !== 'ac-after-inverter') {
    if (!included.has('inverter-efficiency')) {
      daytimePvEnergyKwh /= assumptions.inverterEfficiency;
      nighttimePvEnergyKwh /= assumptions.inverterEfficiency;
      lossApplications.push('inverter-efficiency');
    }
  }

  if (!included.has('battery-discharge-loss')) {
    nighttimePvEnergyKwh /= assumptions.batteryDischargeEfficiency;
    lossApplications.push('battery-discharge-loss');
  }
  if (!included.has('battery-charging-loss')) {
    nighttimePvEnergyKwh /= assumptions.batteryChargingEfficiency;
    lossApplications.push('battery-charging-loss');
  }

  if (resource.outputBoundary === 'panel-dc') {
    if (!included.has('pv-side-losses')) {
      daytimePvEnergyKwh /= assumptions.pvSideEfficiency;
      nighttimePvEnergyKwh /= assumptions.pvSideEfficiency;
      lossApplications.push('pv-side-losses');
    }
    if (!included.has('wiring-losses')) {
      daytimePvEnergyKwh /= assumptions.wiringEfficiency;
      nighttimePvEnergyKwh /= assumptions.wiringEfficiency;
      lossApplications.push('wiring-losses');
    }
  } else if (resource.outputBoundary === 'pv-array-before-inverter') {
    if (!included.has('wiring-losses')) {
      daytimePvEnergyKwh /= assumptions.wiringEfficiency;
      nighttimePvEnergyKwh /= assumptions.wiringEfficiency;
      lossApplications.push('wiring-losses');
    }
  }

  const requiredPvEnergyKwh =
    daytimePvEnergyKwh + nighttimePvEnergyKwh;
  const requiredPvCapacityKwp =
    requiredPvEnergyKwh / resource.dailyYieldKwhPerKwp;

  return {
    requiredPvEnergyKwh,
    requiredPvCapacityKwp,
    lossApplications,
  };
}

export function calculateAdvancedEngineering(
  input: AdvancedEngineeringInput,
  catalogue: EngineeringCatalogue = {
    version: ENGINEERING_CATALOGUE_VERSION,
    inverters: [],
    batteries: [],
    panels: [],
    controllers: [],
  },
): AdvancedEngineeringResult {
  const validationErrors = validateAdvancedEngineeringInput(input);
  if (validationErrors.length > 0) {
    throw new Error(
      validationErrors
        .map((error) => `${error.field}: ${error.message}`)
        .join('; '),
    );
  }

  const appliances: ApplianceInput[] = input.appliances.map((appliance) => ({
    id: appliance.id,
    name: appliance.name,
    quantity: appliance.quantity,
    unitWatts: appliance.unitWatts,
    daytimeHours: appliance.daytimeHours,
    nighttimeHours: appliance.nighttimeHours,
    powerFactor: appliance.powerFactor,
    startingMultiplier: appliance.startingMultiplier,
    includedInScenario: appliance.includedInScenario,
    demandFactor: appliance.demandFactor,
  }));
  const load = calculateLoadSummary(appliances);
  const surge = calculateHighestSingleApplianceSurge(appliances);
  const assumptions = input.assumptions;

  const apparentPowerAvailable = input.appliances
    .filter((appliance) => appliance.includedInScenario !== false)
    .every((appliance) => appliance.powerFactor !== undefined);
  const minimumContinuousApparentPowerVa = apparentPowerAvailable
    ? input.appliances
        .filter((appliance) => appliance.includedInScenario !== false)
        .reduce((sum, appliance) => {
          const demandFactor =
            appliance.includedInScenario === undefined
              ? appliance.demandFactor ?? 0
              : appliance.includedInScenario
                ? 1
                : 0;
          return (
            sum +
            appliance.quantity *
              appliance.unitWatts *
              demandFactor /
              appliance.powerFactor!
          );
        }, 0) / assumptions.outputDeratingFactor
    : null;

  const startingDurationAvailable = input.appliances
    .filter((appliance) => appliance.includedInScenario !== false)
    .every((appliance) => appliance.startingDurationSeconds !== undefined);
  const requiredSurgeDurationSeconds = startingDurationAvailable
    ? Math.max(
        0,
        ...input.appliances
          .filter((appliance) => appliance.includedInScenario !== false)
          .map((appliance) => appliance.startingDurationSeconds ?? 0),
      )
    : null;

  const minimumContinuousRealPowerW =
    load.simultaneousLoadW / assumptions.outputDeratingFactor;
  const batterySideContinuousPowerW =
    minimumContinuousRealPowerW / assumptions.inverterEfficiency;
  const batterySidePeakPowerW =
    surge.requiredSurgePowerW / assumptions.inverterEfficiency;
  const batterySideContinuousCurrentA =
    batterySideContinuousPowerW / assumptions.batteryNominalVoltageV;
  const batterySidePeakCurrentA =
    batterySidePeakPowerW / assumptions.batteryNominalVoltageV;

  const acBackupEnergyKwh =
    (load.simultaneousLoadW * assumptions.backupDurationHours) / 1000;
  const dcEnergyAfterInverterKwh =
    acBackupEnergyKwh / assumptions.inverterEfficiency;
  const batteryEnergyAfterDischargeKwh =
    dcEnergyAfterInverterKwh /
    assumptions.batteryDischargeEfficiency;
  const nominalCapacityKwh =
    batteryEnergyAfterDischargeKwh /
    assumptions.batteryDepthOfDischarge;
  const usableCapacityKwh =
    nominalCapacityKwh * assumptions.batteryDepthOfDischarge;
  const nominalCapacityAh =
    (nominalCapacityKwh * 1000) / assumptions.batteryNominalVoltageV;
  const estimatedBackupHours =
    (usableCapacityKwh *
      assumptions.batteryDischargeEfficiency *
      assumptions.inverterEfficiency) /
    (load.simultaneousLoadW / 1000);

  const warnings: string[] = [];
  const missingData: string[] = [];
  if (!apparentPowerAvailable) {
    warnings.push(
      'Continuous apparent power is unavailable because a selected appliance power factor is missing.',
    );
    missingData.push('appliance-power-factor');
  }
  if (!startingDurationAvailable) {
    warnings.push(
      'Required surge duration is unavailable because a selected appliance starting duration is missing.',
    );
    missingData.push('appliance-starting-duration');
  }

  let pvStatus: AdvancedResultStatus = 'unavailable';
  let requiredPvEnergyKwh: number | null = null;
  let requiredPvCapacityKwp: number | null = null;
  let panelCount: number | null = null;
  let installedCapacityKwp: number | null = null;
  let estimatedDailyGenerationKwh: number | null = null;
  let solarResourceReference: string | null = null;
  const sourceReferences: SourceReference[] = [];
  const componentSnapshots: AdvancedEngineeringResult['componentSnapshots'][number][] =
    [];

  if (input.solarResource) {
    const resourceErrors = validateSolarResource(input.solarResource);
    if (resourceErrors.length > 0) {
      throw new Error(
        resourceErrors
          .map((error) => `${error.field}: ${error.message}`)
          .join('; '),
      );
    }
    const pv = calculatePv(
      input.solarResource,
      assumptions,
      load.daytimeEnergyKwh,
      load.nighttimeEnergyKwh,
    );
    requiredPvEnergyKwh = pv.requiredPvEnergyKwh;
    requiredPvCapacityKwp = pv.requiredPvCapacityKwp;
    solarResourceReference =
      `${input.solarResource.provider}:${input.solarResource.datasetVersion}`;
    sourceReferences.push(input.solarResource.source);
    pvStatus = 'complete';

    const panel = input.selectedPanelId
      ? catalogue.panels.find(
          (candidate) =>
            candidate.id === input.selectedPanelId &&
            candidate.verificationStatus === 'verified',
        )
      : undefined;
    if (panel?.ratedPowerW) {
      panelCount = Math.ceil(
        (requiredPvCapacityKwp * 1000) / panel.ratedPowerW,
      );
      installedCapacityKwp =
        (panelCount * panel.ratedPowerW) / 1000;
      estimatedDailyGenerationKwh =
        installedCapacityKwp * input.solarResource.dailyYieldKwhPerKwp;
    } else {
      warnings.push(
        'Panel count is unavailable because no verified panel specification is selected.',
      );
      missingData.push('verified-panel-specification');
    }
  } else {
    warnings.push(
      'PV sizing is unavailable because no explicit solar-resource record was supplied.',
    );
    missingData.push('solar-resource');
  }

  const inverter = input.selectedInverterId
    ? catalogue.inverters.find(
        (candidate) =>
          candidate.id === input.selectedInverterId &&
          candidate.verificationStatus === 'verified',
      )
    : undefined;
  const inverterCandidate = input.selectedInverterId
    ? catalogue.inverters.find(
        (candidate) => candidate.id === input.selectedInverterId,
      )
    : undefined;
  const battery = input.selectedBatteryId
    ? catalogue.batteries.find(
        (candidate) =>
          candidate.id === input.selectedBatteryId &&
          candidate.verificationStatus === 'verified',
      )
    : undefined;
  const batteryCandidate = input.selectedBatteryId
    ? catalogue.batteries.find(
        (candidate) => candidate.id === input.selectedBatteryId,
      )
    : undefined;
  const panel = input.selectedPanelId
    ? catalogue.panels.find(
        (candidate) =>
          candidate.id === input.selectedPanelId &&
          candidate.verificationStatus === 'verified',
      )
    : undefined;
  const panelCandidate = input.selectedPanelId
    ? catalogue.panels.find(
        (candidate) => candidate.id === input.selectedPanelId,
      )
    : undefined;
  const controller = input.selectedControllerId
    ? catalogue.controllers.find(
        (candidate) =>
          candidate.id === input.selectedControllerId &&
          candidate.verificationStatus === 'verified',
      )
    : undefined;
  const controllerCandidate = input.selectedControllerId
    ? catalogue.controllers.find(
        (candidate) => candidate.id === input.selectedControllerId,
      )
    : undefined;

  const inverterBattery = inverter && battery
    ? checkInverterBatteryCompatibility(inverter, battery, {
        batterySideContinuousPowerW,
        batterySidePeakPowerW,
        requiredSurgeDurationSeconds,
        batteryNominalVoltageV: assumptions.batteryNominalVoltageV,
        minimumContinuousRealPowerW,
        minimumContinuousApparentPowerVa,
        requiredSurgePowerW: surge.requiredSurgePowerW,
        requiredBatteryUsableKwh: usableCapacityKwh,
      })
    : unavailable(
        'Inverter/battery compatibility is unavailable because verified component selections are missing.',
      );

  const panelController = panel && controller
    ? input.arrayConfiguration
      ? checkPanelControllerCompatibility(
          panel,
          controller,
          {
            ...input.arrayConfiguration,
            batteryNominalVoltageV: assumptions.batteryNominalVoltageV,
          },
        )
      : unavailable(
          'Panel/controller compatibility is unavailable because array configuration is missing.',
        )
    : unavailable(
        'Panel/controller compatibility is unavailable because verified component selections are missing.',
      );

  if (!inverter || !battery) {
    warnings.push(
      'No verified inverter/battery selection is available; component compatibility is unavailable.',
    );
    missingData.push('verified-inverter-and-battery');
  }
  if (inverter?.source) sourceReferences.push(inverter.source);
  if (battery?.source) sourceReferences.push(battery.source);
  if (panel?.source) sourceReferences.push(panel.source);
  if (controller?.source) sourceReferences.push(controller.source);
  if (inverter) {
    componentSnapshots.push({
      id: inverter.id,
      category: 'inverter',
      manufacturer: inverter.manufacturer,
      model: inverter.model,
      verificationStatus: inverter.verificationStatus,
      specification: {
        continuousRealPowerW: inverter.continuousRealPowerW,
        continuousApparentPowerVa: inverter.continuousApparentPowerVa,
        ratedPowerFactor: inverter.ratedPowerFactor,
        conversionEfficiency: inverter.conversionEfficiency,
        surgePowerW: inverter.surgePowerW,
        surgeDurationSeconds: inverter.surgeDurationSeconds,
        acVoltageV: inverter.acVoltageV,
        acFrequencyHz: inverter.acFrequencyHz,
        dcVoltageRangeV: inverter.dcVoltageRangeV,
        temperatureDerating: inverter.temperatureDerating,
        batterySideContinuousPowerW: inverter.batterySideContinuousPowerW,
        batterySidePeakPowerW: inverter.batterySidePeakPowerW,
        batterySidePeakDurationSeconds:
          inverter.batterySidePeakDurationSeconds,
        batterySideMaximumCurrentA: inverter.batterySideMaximumCurrentA,
        chargeCurrentLimitA: inverter.chargeCurrentLimitA,
        supportedBatteryVoltagesV:
          inverter.supportedBatteryVoltagesV,
      },
      source: inverter.source,
    });
  }
  if (battery) {
    componentSnapshots.push({
      id: battery.id,
      category: 'battery',
      manufacturer: battery.manufacturer,
      model: battery.model,
      verificationStatus: battery.verificationStatus,
      specification: {
        nominalVoltageV: battery.nominalVoltageV,
        nominalCapacityAh: battery.nominalCapacityAh,
        nominalCapacityKwh: battery.nominalCapacityKwh,
        depthOfDischarge: battery.depthOfDischarge,
        continuousDischargeCurrentA:
          battery.continuousDischargeCurrentA,
        peakDischargeCurrentA: battery.peakDischargeCurrentA,
        peakDischargeDurationSeconds:
          battery.peakDischargeDurationSeconds,
        chargeCurrentLimitA: battery.chargeCurrentLimitA,
        operatingTemperatureC: battery.operatingTemperatureC,
      },
      source: battery.source,
    });
  }
  if (panel) {
    componentSnapshots.push({
      id: panel.id,
      category: 'panel',
      manufacturer: panel.manufacturer,
      model: panel.model,
      verificationStatus: panel.verificationStatus,
      specification: {
        ratedPowerW: panel.ratedPowerW,
        vocV: panel.vocV,
        vmpV: panel.vmpV,
        iscA: panel.iscA,
        impA: panel.impA,
        maximumSystemVoltageV: panel.maximumSystemVoltageV,
        temperatureCoefficientVocPercentPerC:
          panel.temperatureCoefficientVocPercentPerC,
        temperatureCoefficientPowerPercentPerC:
          panel.temperatureCoefficientPowerPercentPerC,
      },
      source: panel.source,
    });
  }
  if (controller) {
    componentSnapshots.push({
      id: controller.id,
      category: 'controller',
      manufacturer: controller.manufacturer,
      model: controller.model,
      verificationStatus: controller.verificationStatus,
      specification: {
        supportedBatteryVoltageV:
          controller.supportedBatteryVoltageV,
        mpptVoltageRangeV: controller.mpptVoltageRangeV,
        maximumPvVoltageV: controller.maximumPvVoltageV,
        maximumInputCurrentA: controller.maximumInputCurrentA,
        maximumPvInputPowerW: controller.maximumPvInputPowerW,
        maximumOutputChargingCurrentA:
          controller.maximumOutputChargingCurrentA,
        mpptChannelCount: controller.mpptChannelCount,
      },
      source: controller.source,
    });
  }
  if (!panel || !controller) {
    warnings.push(
      'No verified panel/controller selection is available; array compatibility is unavailable.',
    );
    missingData.push('verified-panel-and-controller');
  }

  const status: AdvancedResultStatus =
    missingData.length > 0 ? 'unavailable' : 'complete';
  let eligibility:
    | 'MATHEMATICALLY_VALID'
    | 'ENGINEERING_DATA_INCOMPLETE'
    | 'COMPATIBILITY_FAILED'
    | 'SOLAR_RESOURCE_UNAVAILABLE'
    | 'PROVISIONAL'
    | 'PRODUCTION_ELIGIBLE' = 'MATHEMATICALLY_VALID';
  let eligibilityReason =
    'The calculation is mathematically valid but is not a production recommendation.';

  if (
    inverterBattery.status === 'FAIL' ||
    panelController.status === 'FAIL'
  ) {
    eligibility = 'COMPATIBILITY_FAILED';
    eligibilityReason =
      'One or more system compatibility checks failed.';
  } else if (
    !input.solarResource ||
    input.solarResource.outputBoundary === undefined
  ) {
    eligibility = 'SOLAR_RESOURCE_UNAVAILABLE';
    eligibilityReason =
      'A verified solar-resource record is required for production sizing.';
  } else if (
    inverterCandidate?.verificationStatus === 'provisional' ||
    batteryCandidate?.verificationStatus === 'provisional' ||
    panelCandidate?.verificationStatus === 'provisional' ||
    controllerCandidate?.verificationStatus === 'provisional'
  ) {
    eligibility = 'PROVISIONAL';
    eligibilityReason =
      'A selected component is provisional and cannot be used for a production recommendation.';
  } else if (
    !inverter ||
    !battery ||
    !panel ||
    !controller
  ) {
    eligibility = 'ENGINEERING_DATA_INCOMPLETE';
    eligibilityReason =
      'One or more verified component specifications are missing.';
  } else if (
    inverterBattery.status !== 'PASS' ||
    panelController.status !== 'PASS'
  ) {
    eligibility = 'ENGINEERING_DATA_INCOMPLETE';
    eligibilityReason =
      'Compatibility is unavailable because critical specifications are missing.';
  } else if (input.methodologyApproved !== true) {
    eligibility = 'PROVISIONAL';
    eligibilityReason =
      'The advanced methodology has not been approved for production.';
  } else {
    eligibility = 'PRODUCTION_ELIGIBLE';
    eligibilityReason =
      'All production recommendation gates passed.';
  }

  return {
    status,
    eligibility,
    eligibilityReason,
    methodologyVersion: ADVANCED_METHODOLOGY_VERSION,
    catalogueVersion: catalogue.version,
    calculatedAt: new Date().toISOString(),
    requirements: {
      inverter: {
        minimumContinuousRealPowerW,
        minimumContinuousApparentPowerVa,
        requiredSurgePowerW: surge.requiredSurgePowerW,
        requiredSurgeDurationSeconds,
        batterySideContinuousPowerW,
        batterySidePeakPowerW,
        batterySideContinuousCurrentA,
        batterySidePeakCurrentA,
      },
      battery: {
        acBackupEnergyKwh,
        dcEnergyAfterInverterKwh,
        batteryEnergyAfterDischargeKwh,
        nominalCapacityKwh,
        usableCapacityKwh,
        nominalCapacityAh,
        estimatedBackupHours,
        continuousDischargePowerW:
          batterySideContinuousPowerW,
        peakDischargePowerW: batterySidePeakPowerW,
      },
      pv: {
        status: pvStatus,
        acDaytimeDemandKwh: load.daytimeEnergyKwh,
        acNighttimeDemandKwh: load.nighttimeEnergyKwh,
        requiredPvEnergyKwh,
        requiredPvCapacityKwp,
        panelCount,
        installedCapacityKwp,
        estimatedDailyGenerationKwh,
      },
    },
    compatibility: {
      inverterBattery,
      panelController,
    },
    selectedComponents: {
      inverterId: inverter?.id ?? null,
      batteryId: battery?.id ?? null,
      panelId: panel?.id ?? null,
      controllerId: controller?.id ?? null,
    },
    componentSnapshots,
    assumptions,
    warnings,
    missingData,
    traceability: {
      sourceReferences,
      solarResourceReference,
    },
  };
}
