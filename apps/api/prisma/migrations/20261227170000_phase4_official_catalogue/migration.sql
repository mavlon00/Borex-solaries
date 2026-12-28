INSERT INTO "EngineeringComponent" (
  "id", "category", "modelKey", "manufacturer", "model", "regionalVariant",
  "specification", "fieldSources", "sourceReferences", "limitations",
  "verificationStatus", "verificationDate", "reviewer", "catalogueVersion",
  "effectiveFrom", "createdAt", "updatedAt"
) VALUES
(
  'a86a1e2f-abf2-458f-b74d-b855560b63c8',
  'INVERTER',
  'victron-multiplus-ii-48-5000-70-50-230v',
  'Victron Energy',
  'MultiPlus-II 48/5000/70-50',
  '230 V',
  jsonb_build_object(
    'continuousRealPowerW', 4000,
    'continuousApparentPowerVa', 5000,
    'ratedPowerFactor', 0.8,
    'conversionEfficiency', 0.95,
    'surgePowerW', 9000,
    'acVoltageV', 230,
    'acFrequencyHz', 50,
    'dcVoltageRangeV', jsonb_build_object('minimum', 38, 'maximum', 66),
    'chargeCurrentLimitA', 70,
    'supportedBatteryVoltagesV', jsonb_build_array(48)
  ),
  jsonb_build_object(
    'continuousRealPowerW', 'Official Victron datasheet, 4000 W at 25 C',
    'continuousApparentPowerVa', 'Official Victron datasheet, 5000 VA',
    'ratedPowerFactor', 'Derived from 4000 W / 5000 VA; stored separately from manufacturer rating',
    'conversionEfficiency', 'Official Victron datasheet, maximum efficiency 95%',
    'surgePowerW', 'Official Victron datasheet, peak power 9000 W',
    'dcVoltageRangeV', 'Official Victron datasheet, 38-66 V',
    'chargeCurrentLimitA', 'Official Victron datasheet, 70 A'
  ),
  jsonb_build_object(
    'sources', jsonb_build_array(jsonb_build_object(
      'sourceName', 'Victron MultiPlus-II official datasheet',
      'sourceUrl', 'https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-II-inverter-charger-EN-.pdf',
      'documentTitle', 'MultiPlus-II Inverter/Charger',
      'documentRevision', 'Official datasheet PDF; exact revision metadata unavailable',
      'accessedAt', '2026-12-27',
      'limitations', 'Surge duration, battery-side continuous and peak power, temperature derating, and exact rated power factor remain missing.'
    ))
  ),
  jsonb_build_object(
    'status', 'PROVISIONAL',
    'missing', jsonb_build_array(
      'surgeDurationSeconds',
      'temperatureDerating',
      'batterySideContinuousPowerW',
      'batterySidePeakPowerW',
      'batterySidePeakDurationSeconds',
      'batterySideMaximumCurrentA'
    )
  ),
  'PROVISIONAL',
  '2026-12-27T00:00:00Z',
  'Phase 4 engineering data integration',
  'phase4-official-1',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z'
),
(
  'daac7f8f-d2d7-48c7-838a-bec0c3922ba5',
  'BATTERY',
  'pylontech-us5000',
  'Pylontech',
  'US5000',
  NULL,
  jsonb_build_object(
    'nominalVoltageV', 48,
    'nominalCapacityAh', 100,
    'nominalCapacityKwh', 4.8,
    'depthOfDischarge', 0.95,
    'continuousDischargeCurrentA', 100,
    'peakDischargeCurrentA', 200,
    'peakDischargeDurationSeconds', 15,
    'chargeCurrentLimitA', 100,
    'operatingTemperatureC', jsonb_build_object('minimum', -10, 'maximum', 55),
    'bmsCharacteristics', jsonb_build_array('Short current less than 2000 A for 1 ms'),
    'seriesParallelRestrictions', jsonb_build_array('Maximum 20 modules in a single string per official datasheet'),
    'communicationRequirements', jsonb_build_array('RS485', 'CAN')
  ),
  jsonb_build_object(
    'nominalVoltageV', 'Official Pylontech US5000 datasheet',
    'nominalCapacityKwh', 'Official Pylontech US5000 datasheet',
    'nominalCapacityAh', 'Derived from 4.8 kWh / 48 V',
    'depthOfDischarge', 'Official Pylontech US5000 datasheet',
    'continuousDischargeCurrentA', 'Official Pylontech US5000 datasheet, normal 100 A',
    'peakDischargeCurrentA', 'Official Pylontech US5000 datasheet, 121-200 A at 15 s',
    'peakDischargeDurationSeconds', 'Official Pylontech US5000 datasheet, 15 s',
    'chargeCurrentLimitA', 'Official Pylontech US5000 datasheet, normal 100 A',
    'operatingTemperatureC', 'Official Pylontech US5000 datasheet'
  ),
  jsonb_build_object(
    'sources', jsonb_build_array(
      jsonb_build_object(
        'sourceName', 'Pylontech US5000 official datasheet',
        'sourceUrl', 'https://www.pylontech.us/profile/upload_us/2026/02/03/US%205000%20Spec_1770087922593.pdf',
        'documentTitle', 'US 5000 Residential ESS',
        'documentRevision', 'EN-SD-250424',
        'accessedAt', '2026-12-27',
        'limitations', 'Official datasheet does not provide a complete operating-voltage range or maximum-charge/minimum-discharge voltage.'
      ),
      jsonb_build_object(
        'sourceName', 'Pylontech official US5000 product API',
        'sourceUrl', 'https://www.pylontech.us/prod-api/api/product/US5000',
        'documentTitle', 'US5000 technical specifications',
        'documentRevision', 'Live official product API response',
        'accessedAt', '2026-12-27',
        'limitations', 'Product API and datasheet differ on single-string quantity and temperature values; datasheet is authoritative for this record.'
      )
    )
  ),
  jsonb_build_object(
    'status', 'PROVISIONAL',
    'missing', jsonb_build_array(
      'operatingVoltageRangeV',
      'maximumChargeVoltageV',
      'minimumDischargeVoltageV',
      'manufacturerApprovedInverterCompatibility'
    )
  ),
  'PROVISIONAL',
  '2026-12-27T00:00:00Z',
  'Phase 4 engineering data integration',
  'phase4-official-1',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z'
),
(
  '229f4377-907b-40be-85a4-2d05cf9a1f24',
  'PANEL',
  'trina-tsm-neg9rh-25-445w',
  'Trinasolar',
  'TSM-NEG9RH.25',
  '445 W',
  jsonb_build_object(
    'ratedPowerW', 445,
    'vocV', 35.7,
    'vmpV', 29.9,
    'iscA', 15.84,
    'impA', 14.89,
    'maximumSystemVoltageV', 1500,
    'temperatureCoefficientVocPercentPerC', -0.24,
    'temperatureCoefficientPowerPercentPerC', -0.29,
    'temperatureCoefficientIscPercentPerC', 0.04,
    'maximumSeriesFuseA', 30,
    'operatingTemperatureC', jsonb_build_object('minimum', -40, 'maximum', 85),
    'moduleEfficiencyPercent', 22.3
  ),
  jsonb_build_object(
    'ratedPowerW', 'Official Trinasolar datasheet, 445 W',
    'vocV', 'Official Trinasolar datasheet, 35.7 V',
    'vmpV', 'Official Trinasolar datasheet, 29.9 V',
    'iscA', 'Official Trinasolar datasheet, 15.84 A',
    'impA', 'Official Trinasolar datasheet, 14.89 A',
    'maximumSystemVoltageV', 'Official Trinasolar datasheet, 1500 V DC',
    'temperatureCoefficientVocPercentPerC', 'Official Trinasolar datasheet, -0.24%/C',
    'temperatureCoefficientPowerPercentPerC', 'Official Trinasolar datasheet, -0.29%/C',
    'temperatureCoefficientIscPercentPerC', 'Official Trinasolar datasheet, 0.04%/C',
    'maximumSeriesFuseA', 'Official Trinasolar datasheet, 30 A'
  ),
  jsonb_build_object(
    'sources', jsonb_build_array(jsonb_build_object(
      'sourceName', 'Trinasolar official Vertex S+ datasheet',
      'sourceUrl', 'https://www-cdn.trinasolar.com/wwwstorage/sites/17/DT-M-0130-NA-EN-A-Datasheet_Vertex-S_NEG9RH.25_2026_A.pdf',
      'documentTitle', 'TSM-NEG9RH.25 420-445W dual-glass module datasheet',
      'documentRevision', 'DT-M-0130-NA-EN-A / 2026_A',
      'accessedAt', '2026-12-27',
      'limitations', 'The datasheet is for the 445 W model and exact manufacturing region should be confirmed before installation.'
    ))
  ),
  jsonb_build_object(
    'status', 'VERIFIED',
    'limitations', jsonb_build_array(
      'Exact manufacturing region and current revision must remain traceable.'
    )
  ),
  'VERIFIED',
  '2026-12-27T00:00:00Z',
  'Phase 4 engineering data integration',
  'phase4-official-1',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z'
),
(
  'e7e07ae1-3721-4126-93dd-b3969939a3aa',
  'CONTROLLER',
  'victron-smartsolar-mppt-250-70-tr',
  'Victron Energy',
  'SmartSolar MPPT 250/70-Tr',
  'TR screw terminals',
  jsonb_build_object(
    'supportedBatteryVoltageV', jsonb_build_array(12, 24, 36, 48),
    'maximumPvVoltageV', 250,
    'maximumInputCurrentA', 35,
    'maximumPvInputPowerW', 4000,
    'maximumOutputChargingCurrentA', 70,
    'mpptChannelCount', 1,
    'temperatureDerating', jsonb_build_object(
      'minimumTemperatureC', -30,
      'maximumTemperatureC', 60,
      'deratingFactor', 1
    ),
    'supportedBatteryChemistries', jsonb_build_array('Lead-acid', 'Lithium')
  ),
  jsonb_build_object(
    'supportedBatteryVoltageV', 'Official Victron MPPT datasheet',
    'maximumPvVoltageV', 'Official Victron MPPT datasheet, 250 V absolute maximum',
    'maximumInputCurrentA', 'Official Victron MPPT datasheet, 35 A',
    'maximumPvInputPowerW', 'Official Victron MPPT datasheet, 4000 W at 48 V',
    'maximumOutputChargingCurrentA', 'Official Victron MPPT datasheet, 70 A',
    'temperatureDerating', 'Official Victron MPPT datasheet, full output up to 40 C'
  ),
  jsonb_build_object(
    'sources', jsonb_build_array(jsonb_build_object(
      'sourceName', 'Victron SmartSolar MPPT official datasheet',
      'sourceUrl', 'https://www.victronenergy.com/upload/documents/Datasheet-SmartSolar-charge-controller-MPPT-250-60-and-250-70-EN.pdf',
      'documentTitle', 'SmartSolar Charge Controllers MPPT 250/60 and MPPT 250/70',
      'documentRevision', 'Official datasheet PDF; exact revision metadata unavailable',
      'accessedAt', '2026-12-27',
      'limitations', 'Exact MPPT operating voltage range and channel-specific limits are missing.'
    ))
  ),
  jsonb_build_object(
    'status', 'PROVISIONAL',
    'missing', jsonb_build_array(
      'mpptVoltageRangeV',
      'channelLimits'
    )
  ),
  'PROVISIONAL',
  '2026-12-27T00:00:00Z',
  'Phase 4 engineering data integration',
  'phase4-official-1',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z',
  '2026-12-27T00:00:00Z'
);

INSERT INTO "EngineeringCatalogueSnapshot" (
  "id", "version", "components", "createdBy", "createdAt"
) VALUES (
  '7edc70db-b841-46c7-872e-2d564c920af3',
  'phase4-official-1',
  (
    SELECT jsonb_agg(
      jsonb_build_object(
        'id', "id",
        'category', "category",
        'modelKey', "modelKey",
        'manufacturer', "manufacturer",
        'model', "model",
        'regionalVariant', "regionalVariant",
        'specification', "specification",
        'fieldSources', "fieldSources",
        'sourceReferences', "sourceReferences",
        'limitations', "limitations",
        'verificationStatus', "verificationStatus",
        'verificationDate', "verificationDate",
        'reviewer', "reviewer",
        'catalogueVersion', "catalogueVersion",
        'effectiveFrom', "effectiveFrom",
        'deprecatedAt', "deprecatedAt"
      )
    )
    FROM "EngineeringComponent"
    WHERE "catalogueVersion" = 'phase4-official-1'
  ),
  'phase4-migration',
  '2026-12-27T00:00:00Z'
);
