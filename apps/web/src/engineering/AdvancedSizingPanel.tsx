import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Save } from 'lucide-react';

import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { Load } from '../persistence/types';
import type {
  CatalogueComponent,
  EngineeringCalculationResponse,
  EngineeringCatalogueResponse,
} from './types';
import {
  buildEngineeringRequest,
  type AdvancedSizingFormValues,
} from './request';

type Props = {
  loads: readonly Load[];
  projectId?: string;
  projectName: string;
  premiumAccess: boolean | null;
  onStartTrial: () => void;
  onUpgrade: () => void;
};

const emptyForm: AdvancedSizingFormValues = {
  backupDurationHours: '',
  batteryNominalVoltageV: '',
  inverterEfficiency: '',
  outputDeratingFactor: '',
  batteryDepthOfDischarge: '',
  batteryDischargeEfficiency: '',
  batteryChargingEfficiency: '',
  pvSideEfficiency: '',
  wiringEfficiency: '',
  latitude: '',
  longitude: '',
  selectedInverterId: '',
  selectedBatteryId: '',
  selectedPanelId: '',
  selectedControllerId: '',
  seriesModules: '',
  parallelStrings: '',
  minimumOperatingTemperatureC: '',
  operatingTemperatureC: '',
};

export default function AdvancedSizingPanel({
  loads,
  projectId,
  projectName,
  premiumAccess,
  onStartTrial,
  onUpgrade,
}: Props) {
  const { request } = useAuth();
  const [form, setForm] =
    useState<AdvancedSizingFormValues>(emptyForm);
  const [saved, setSaved] = useState<EngineeringCalculationResponse[]>([]);
  const [current, setCurrent] =
    useState<EngineeringCalculationResponse | null>(null);
  const [status, setStatus] = useState<
    'idle' | 'saving' | 'saved' | 'failed'
  >('idle');
  const [error, setError] = useState('');
  const [catalogue, setCatalogue] =
    useState<EngineeringCatalogueResponse | null>(null);
  const [providerStatus, setProviderStatus] = useState<
    'available' | 'unavailable' | 'unknown'
  >('unknown');

  useEffect(() => {
    if (premiumAccess === null) {
      return;
    }
    if (!premiumAccess) {
      setError('Advanced sizing requires Premium access.');
      return;
    }
    let active = true;
    Promise.all([
      request<EngineeringCalculationResponse[]>(
        '/engineering/calculations',
      ),
      request<EngineeringCatalogueResponse>('/engineering/catalogue'),
      request<{ status: 'available' | 'unavailable'; reason?: string }>(
        '/engineering/solar-provider/status',
      ),
    ])
      .then(([records, catalogueResponse, solarStatus]) => {
        if (!active) return;
        setCatalogue(catalogueResponse);
        setProviderStatus(solarStatus.status);
        setSaved(records);
        if (records[0]) {
          setCurrent(records[0]);
          setForm(formFromRecord(records[0]));
        }
      })
      .catch((caught) => {
        if (!active) return;
        setError(
          caught instanceof ApiError && caught.status === 403
            ? 'Advanced sizing requires the existing Premium entitlement.'
            : 'Saved advanced sizing results could not be loaded.',
        );
      });
    return () => {
      active = false;
    };
  }, [request, premiumAccess]);

  const formFromRecord = (
    record: EngineeringCalculationResponse,
  ): AdvancedSizingFormValues => ({
    backupDurationHours:
      String(record.inputs.assumptions.backupDurationHours),
    batteryNominalVoltageV:
      String(record.inputs.assumptions.batteryNominalVoltageV),
    inverterEfficiency:
      String(record.inputs.assumptions.inverterEfficiency),
    outputDeratingFactor:
      String(record.inputs.assumptions.outputDeratingFactor),
    batteryDepthOfDischarge:
      String(record.inputs.assumptions.batteryDepthOfDischarge),
    batteryDischargeEfficiency:
      String(record.inputs.assumptions.batteryDischargeEfficiency),
    batteryChargingEfficiency:
      String(record.inputs.assumptions.batteryChargingEfficiency),
    pvSideEfficiency:
      String(record.inputs.assumptions.pvSideEfficiency),
    wiringEfficiency:
      String(record.inputs.assumptions.wiringEfficiency),
    latitude:
      record.inputs.solarResourceRequest?.latitude.toString() ?? '',
    longitude:
      record.inputs.solarResourceRequest?.longitude.toString() ?? '',
    selectedInverterId:
      record.inputs.selectedInverterId ?? '',
    selectedBatteryId:
      record.inputs.selectedBatteryId ?? '',
    selectedPanelId:
      record.inputs.selectedPanelId ?? '',
    selectedControllerId:
      record.inputs.selectedControllerId ?? '',
    seriesModules:
      record.inputs.arrayConfiguration?.seriesModules.toString() ?? '',
    parallelStrings:
      record.inputs.arrayConfiguration?.parallelStrings.toString() ?? '',
    minimumOperatingTemperatureC:
      record.inputs.arrayConfiguration?.minimumOperatingTemperatureC.toString() ??
      '',
    operatingTemperatureC:
      record.inputs.arrayConfiguration?.operatingTemperatureC.toString() ??
      '',
  });

  const update = (
    field: keyof AdvancedSizingFormValues,
    value: string,
  ) => {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
    setStatus('idle');
  };

  const submit = async () => {
    setError('');
    setStatus('saving');
    let body;
    try {
      body = buildEngineeringRequest(
        loads,
        form,
        projectId,
        current?.localId ?? crypto.randomUUID(),
        projectName,
        current?.version,
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Advanced sizing input is invalid.',
      );
      setStatus('failed');
      return;
    }

    try {
      const response = current
        ? await request<EngineeringCalculationResponse>(
            `/engineering/calculations/${current.id}`,
            {
              method: 'PATCH',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            },
          )
        : await request<EngineeringCalculationResponse>(
            '/engineering/calculations',
            {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            },
          );
      setCurrent(response);
      setSaved((records) => [
        response,
        ...records.filter((record) => record.id !== response.id),
      ]);
      setStatus('saved');
    } catch (caught) {
      setStatus('failed');
      setError(
        caught instanceof ApiError && caught.status === 409
          ? 'This advanced result changed in another session. Reopen it before saving.'
          : 'Advanced sizing could not be calculated or saved.',
      );
    }
  };

  const reopen = (record: EngineeringCalculationResponse) => {
    setCurrent(record);
    setStatus('saved');
    setError('');
    setForm(formFromRecord(record));
  };

  const result = current?.result;
  const components = catalogue?.components ?? [];
  const componentOptions = (
    category: CatalogueComponent['category'],
  ) =>
    components.filter(
      (component) => component.category === category,
    );
  const selectedComponent = (
    category: CatalogueComponent['category'],
  ) => {
    const id =
      category === 'INVERTER'
        ? form.selectedInverterId
        : category === 'BATTERY'
          ? form.selectedBatteryId
          : category === 'PANEL'
            ? form.selectedPanelId
            : form.selectedControllerId;
    return components.find((component) => component.id === id);
  };
  return (
    <section className="panel advancedSizing">
      <div className="eyebrow">SYSTEM PARAMETERS</div>
      <h2>Advanced sizing</h2>
      <p className="advancedHint">
        Enter explicit engineering assumptions. The backend calculates
        requirements and never substitutes missing component data.
      </p>
      {premiumAccess === null ? (
        <p className="advancedHint" role="status">Checking Premium access…</p>
      ) : !premiumAccess ? (
        <div className="advancedUpgrade">
          <p>Unlock the existing backend-verified advanced sizing workflow with Premium.</p>
          <button className="primaryButton" type="button" onClick={onStartTrial}>
            Start 7-day trial
          </button>
          <button className="secondaryButton" type="button" onClick={onUpgrade}>
            Upgrade with Paystack
          </button>
          {error && <div className="authError" role="status">{error}</div>}
        </div>
      ) : (
      <>
      <div className="advancedProvider">
        <b>PVGIS provider</b>
        <span>
          {providerStatus === 'available'
            ? 'Available'
            : providerStatus === 'unavailable'
              ? 'Unavailable'
              : 'Checking'}
        </span>
      </div>
      <div className="advancedComponentGrid">
        {(
          [
            ['INVERTER', 'selectedInverterId', 'Inverter'],
            ['BATTERY', 'selectedBatteryId', 'Battery'],
            ['PANEL', 'selectedPanelId', 'Panel'],
            ['CONTROLLER', 'selectedControllerId', 'Controller'],
          ] as const
        ).map(([category, field, label]) => (
          <label className="fieldLabel" key={category}>
            {label}
            <select
              value={form[field]}
              onChange={(event) => update(field, event.target.value)}
            >
              <option value="">No verified selection</option>
              {componentOptions(category).map((component) => (
                <option key={component.id} value={component.id}>
                  {component.manufacturer} {component.model} ·{' '}
                  {component.verificationStatus}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {(
        ['INVERTER', 'BATTERY', 'PANEL', 'CONTROLLER'] as const
      ).map((category) => {
        const component = selectedComponent(category);
        if (!component) return null;
        const source = component.sourceReferences.sources?.[0];
        return (
          <div className="advancedComponentInfo" key={category}>
            <b>
              {component.manufacturer} {component.model}
            </b>
            <span>
              {component.verificationStatus} ·{' '}
              {component.catalogueVersion}
            </span>
            {source?.sourceUrl && (
              <a
                href={source.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                {source.documentTitle ?? source.sourceName ?? 'Source'}
              </a>
            )}
          </div>
        );
      })}
      <div className="advancedFields">
        {(
          [
            ['backupDurationHours', 'Backup duration (hours)'],
            ['batteryNominalVoltageV', 'Battery voltage (V)'],
            ['inverterEfficiency', 'Inverter efficiency (0-1)'],
            ['outputDeratingFactor', 'Output derating (0-1)'],
            ['batteryDepthOfDischarge', 'Depth of discharge (0-1)'],
            ['batteryDischargeEfficiency', 'Battery discharge (0-1)'],
            ['batteryChargingEfficiency', 'Battery charging (0-1)'],
            ['pvSideEfficiency', 'PV-side efficiency (0-1)'],
            ['wiringEfficiency', 'Wiring efficiency (0-1)'],
            ['latitude', 'Latitude (optional)'],
            ['longitude', 'Longitude (optional)'],
            ['seriesModules', 'Array series modules'],
            ['parallelStrings', 'Array parallel strings'],
            [
              'minimumOperatingTemperatureC',
              'Minimum operating temperature (C)',
            ],
            [
              'operatingTemperatureC',
              'Operating temperature (C)',
            ],
          ] as const
        ).map(([field, label]) => (
          <label className="fieldLabel" key={field}>
            {label}
            <input
              type="number"
              value={form[field]}
              onChange={(event) => update(field, event.target.value)}
            />
          </label>
        ))}
      </div>
      <button
        className="primaryButton advancedSubmit"
        disabled={status === 'saving'}
        onClick={() => void submit()}
      >
        <Save size={16} />
        {status === 'saving'
          ? 'Calculating…'
          : current
            ? 'Recalculate and save'
            : 'Request advanced sizing'}
      </button>
      {status === 'saved' && (
        <div className="advancedSaved">
          <Check size={14} /> Saved
        </div>
      )}
      {error && <div className="authError">{error}</div>}
      {result && (
        <div className="advancedResult">
          <div className="advancedStatus">
            <AlertTriangle size={16} />
            <span>
              {result.status === 'complete'
                ? 'Requirements complete'
                : 'Requirements partially unavailable'}
            </span>
          </div>
          <ResultLine
            label="Production eligibility"
            value={result.eligibility}
          />
          <p className="advancedEligibility">
            {result.eligibilityReason}
          </p>
          <ResultLine
            label="Continuous real power"
            value={`${result.requirements.inverter.minimumContinuousRealPowerW.toFixed(2)} W`}
          />
          <ResultLine
            label="Continuous apparent power"
            value={
              result.requirements.inverter.minimumContinuousApparentPowerVa ===
              null
                ? 'Unavailable'
                : `${result.requirements.inverter.minimumContinuousApparentPowerVa.toFixed(2)} VA`
            }
          />
          <ResultLine
            label="Nominal battery capacity"
            value={`${result.requirements.battery.nominalCapacityKwh.toFixed(2)} kWh`}
          />
          <ResultLine
            label="Nominal battery capacity"
            value={`${result.requirements.battery.nominalCapacityAh.toFixed(2)} Ah`}
          />
          <ResultLine
            label="PV capacity"
            value={
              result.requirements.pv.requiredPvCapacityKwp === null
                ? 'Unavailable'
                : `${result.requirements.pv.requiredPvCapacityKwp.toFixed(3)} kWp`
            }
          />
          <ResultLine
            label="Inverter/battery compatibility"
            value={result.compatibility.inverterBattery.status}
          />
          <ResultLine
            label="Panel/controller compatibility"
            value={result.compatibility.panelController.status}
          />
          {result.warnings.length > 0 && (
            <ul className="advancedWarnings">
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {saved.length > 0 && (
        <div className="advancedSavedList">
          <b>Saved advanced results</b>
          {saved.map((record) => (
            <button key={record.id} onClick={() => reopen(record)}>
              {record.name} · v{record.version}
            </button>
          ))}
        </div>
      )}
      </>
      )}
    </section>
  );
}

function ResultLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="advancedLine">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
