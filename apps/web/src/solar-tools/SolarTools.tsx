import { useMemo, useState } from 'react';
import { BatteryCharging, Bolt, Check, ShieldCheck, Sun } from 'lucide-react';

import {
  estimateBatteryEnergy,
  estimateInverterSurge,
  estimatePvEnergy,
} from './calculations';

const checklistItems = [
  'Confirm the design and equipment ratings against the applicable electrical code.',
  'Verify DC and AC isolation points and label them clearly.',
  'Check overcurrent protection and interrupt ratings for each circuit.',
  'Confirm conductor type, size, routing, temperature rating, and voltage drop.',
  'Verify polarity and protective earthing before energizing.',
  'Check battery BMS limits, clearances, ventilation, and operating temperature.',
  'Inspect terminations, enclosure ratings, strain relief, and cable protection.',
  'Record commissioning checks and leave an emergency shutdown procedure.',
];

export default function SolarTools() {
  const [pvCapacity, setPvCapacity] = useState('5');
  const [sunHours, setSunHours] = useState('4.5');
  const [systemLosses, setSystemLosses] = useState('20');
  const [batteryVoltage, setBatteryVoltage] = useState('48');
  const [batteryAh, setBatteryAh] = useState('100');
  const [depthOfDischarge, setDepthOfDischarge] = useState('80');
  const [dischargeEfficiency, setDischargeEfficiency] = useState('95');
  const [motorRunning, setMotorRunning] = useState('900');
  const [motorStarting, setMotorStarting] = useState('2200');
  const [otherLoads, setOtherLoads] = useState('500');
  const [inverterContinuous, setInverterContinuous] = useState('1500');
  const [inverterSurge, setInverterSurge] = useState('3000');
  const [checkedItems, setCheckedItems] = useState<Set<number>>(() => new Set());

  const pvEstimate = useMemo(() => {
    try {
      return estimatePvEnergy(
        Number(pvCapacity),
        Number(sunHours),
        Number(systemLosses) / 100,
      );
    } catch {
      return null;
    }
  }, [pvCapacity, sunHours, systemLosses]);
  const batteryEstimate = useMemo(() => {
    try {
      return estimateBatteryEnergy(
        Number(batteryVoltage),
        Number(batteryAh),
        Number(depthOfDischarge) / 100,
        Number(dischargeEfficiency) / 100,
      );
    } catch {
      return null;
    }
  }, [batteryVoltage, batteryAh, depthOfDischarge, dischargeEfficiency]);
  const surgeEstimate = useMemo(() => {
    try {
      return estimateInverterSurge(
        Number(motorRunning),
        Number(motorStarting),
        Number(otherLoads),
        Number(inverterContinuous),
        Number(inverterSurge),
      );
    } catch {
      return null;
    }
  }, [
    motorRunning,
    motorStarting,
    otherLoads,
    inverterContinuous,
    inverterSurge,
  ]);

  const toggleChecklistItem = (index: number) => {
    setCheckedItems((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <div className="toolGrid solarToolGrid">
      <article className="toolCard solarToolCard">
        <span className="quickIcon"><Sun size={22} /></span>
        <div className="toolTag">PV resource</div>
        <h3>Peak sun hours</h3>
        <p>
          A peak sun hour is one kilowatt-hour of solar energy per square metre,
          expressed as the equivalent number of hours at 1 kW/m² irradiance.
          Irradiance is instantaneous power; daily irradiation is energy
          accumulated over time.
        </p>
        <div className="solarCalculator">
          <b>Daily PV energy estimate</b>
          <div className="solarToolFields">
            <NumberField label="PV array (kWp)" value={pvCapacity} onChange={setPvCapacity} min="0.1" step="0.1" />
            <NumberField label="Peak sun hours" value={sunHours} onChange={setSunHours} min="0" step="0.1" />
            <NumberField label="System losses (%)" value={systemLosses} onChange={setSystemLosses} min="0" max="99" step="1" />
          </div>
          {pvEstimate ? (
            <div className="solarResult">
              <ResultLine label="Before losses" value={`${pvEstimate.nominalKwh.toFixed(1)} kWh/day`} />
              <ResultLine label="Estimated after losses" value={`${pvEstimate.estimatedKwh.toFixed(1)} kWh/day`} />
            </div>
          ) : <p className="solarValidation" role="status">Enter a valid capacity, sun-hour estimate, and loss percentage below 100%.</p>}
          <p className="solarAssumption">
            Estimate = array kWp × peak sun hours × (1 − loss fraction). Example
            inputs are illustrative, not a site forecast.
          </p>
        </div>
        <details className="solarLearning">
          <summary>Planning notes and references</summary>
          <ul>
            <li>Use a location- and season-appropriate solar resource value; do not assume one value fits every site.</li>
            <li>Shading, array orientation, soiling, module temperature, wiring, conversion losses, clipping, and downtime affect delivered energy.</li>
            <li>For example, 5 kWp × 4.5 peak sun hours × 0.8 gives an estimated 18 kWh/day after the selected 20% loss assumption.</li>
          </ul>
          <p>
            Use <a href="https://pvwatts.nrel.gov/" target="_blank" rel="noreferrer">NREL PVWatts</a> for a location-based estimate and
            verify assumptions with project-specific data. PV array design should
            follow applicable local codes and IEC 62548-1.
          </p>
        </details>
      </article>

      <article className="toolCard solarToolCard">
        <span className="quickIcon"><BatteryCharging size={22} /></span>
        <div className="toolTag">Storage guidance</div>
        <h3>Lithium battery basics</h3>
        <p>
          Voltage and ampere-hours describe a battery’s nominal energy
          approximately as volts × ampere-hours. Watt-hours and kilowatt-hours
          express energy; they are not the same as power in watts.
        </p>
        <div className="solarCalculator">
          <b>Nominal versus usable battery energy</b>
          <div className="solarToolFields">
            <NumberField label="Nominal voltage (V)" value={batteryVoltage} onChange={setBatteryVoltage} min="1" step="1" />
            <NumberField label="Capacity (Ah)" value={batteryAh} onChange={setBatteryAh} min="1" step="1" />
            <NumberField label="Depth of discharge (%)" value={depthOfDischarge} onChange={setDepthOfDischarge} min="1" max="100" step="1" />
            <NumberField label="Discharge efficiency (%)" value={dischargeEfficiency} onChange={setDischargeEfficiency} min="1" max="100" step="1" />
          </div>
          {batteryEstimate ? (
            <div className="solarResult">
              <ResultLine label="Nominal energy" value={`${batteryEstimate.nominalKwh.toFixed(2)} kWh`} />
              <ResultLine label="Estimated usable energy" value={`${batteryEstimate.usableKwh.toFixed(2)} kWh`} />
            </div>
          ) : <p className="solarValidation" role="status">Enter positive capacity, voltage, and percentage values from 1–100.</p>}
          <p className="solarAssumption">
            Usable estimate = nominal kWh × selected depth of discharge × selected
            discharge efficiency. It does not replace the battery manufacturer’s limits.
          </p>
        </div>
        <details className="solarLearning">
          <summary>Charging, discharging, and sizing notes</summary>
          <ul>
            <li>Nominal capacity is not the same as energy available to loads. Depth of discharge and conversion losses reduce usable energy.</li>
            <li>Check the battery management system’s continuous and peak charge/discharge current, temperature limits, and compatible inverter settings.</li>
            <li>Charging efficiency, charge rate, cell balancing, temperature, and battery age affect real operation. Size from the required energy and backup duration.</li>
          </ul>
          <p>
            Battery and inverter compatibility must be checked against the exact
            product documentation, such as <a href="https://www.victronenergy.com/live/battery_compatibility:start" target="_blank" rel="noreferrer">Victron’s battery compatibility guidance</a>.
          </p>
        </details>
      </article>

      <article className="toolCard solarToolCard">
        <span className="quickIcon"><Bolt size={22} /></span>
        <div className="toolTag">Inverter planning</div>
        <h3>Starting surge</h3>
        <p>
          Running current is the steady operating current. Starting current is
          the brief current drawn during motor acceleration; inrush describes
          the transient at energization. Compressor and pump behavior varies by
          motor, load, supply, and starting method.
        </p>
        <div className="solarCalculator">
          <b>Compare running and starting demand</b>
          <div className="solarToolFields">
            <NumberField label="Motor running power (W)" value={motorRunning} onChange={setMotorRunning} min="0" step="10" />
            <NumberField label="Motor starting power (W)" value={motorStarting} onChange={setMotorStarting} min="0" step="10" />
            <NumberField label="Other simultaneous loads (W)" value={otherLoads} onChange={setOtherLoads} min="0" step="10" />
            <NumberField label="Inverter continuous rating (W)" value={inverterContinuous} onChange={setInverterContinuous} min="0" step="10" />
            <NumberField label="Inverter surge rating (W)" value={inverterSurge} onChange={setInverterSurge} min="0" step="10" />
          </div>
          {surgeEstimate ? (
            <div className="solarResult">
              <ResultLine label="Combined running demand" value={`${surgeEstimate.runningWatts.toFixed(0)} W · ${surgeEstimate.runningLoadFits ? 'within entered rating' : 'above entered rating'}`} />
              <ResultLine label="Starting demand" value={`${surgeEstimate.startingWatts.toFixed(0)} W · ${surgeEstimate.startingLoadFits ? 'within entered rating' : 'above entered rating'}`} />
            </div>
          ) : <p className="solarValidation" role="status">Enter non-negative equipment and inverter ratings.</p>}
          <p className="solarAssumption">
            This comparison adds other simultaneous running loads during motor
            start. Confirm duration, overload curves, VA/power factor, and voltage
            limits in the inverter and appliance documentation.
          </p>
        </div>
        <details className="solarLearning">
          <summary>Interpreting motor and inverter ratings</summary>
          <ul>
            <li>Where available, use manufacturer starting watts/VA or starting current and the expected supply voltage.</li>
            <li>Do not apply a universal surge multiplier. Locked-rotor current, soft starters, compressor type, and operating conditions change the requirement.</li>
            <li>Check whether other critical loads can run at the same time and whether the inverter supports the required surge duration.</li>
          </ul>
        </details>
      </article>

      <article className="toolCard solarToolCard">
        <span className="quickIcon"><ShieldCheck size={22} /></span>
        <div className="toolTag">Field checklist</div>
        <h3>Installation safety</h3>
        <p>
          A safe installation depends on coordinated equipment, conductors,
          protection, isolation, earthing, and commissioning—not a single
          component or generic checklist.
        </p>
        <div className="safetyChecklist">
          <div className="safetyChecklistHead">
            <b>Pre-energization checks</b>
            <span>{checkedItems.size}/{checklistItems.length} checked</span>
          </div>
          {checklistItems.map((item, index) => (
            <label className="safetyCheckItem" key={item}>
              <input
                type="checkbox"
                checked={checkedItems.has(index)}
                onChange={() => toggleChecklistItem(index)}
              />
              <span>{item}</span>
              {checkedItems.has(index) && <Check size={15} aria-hidden="true" />}
            </label>
          ))}
        </div>
        <details className="solarLearning">
          <summary>Installation engineering notes</summary>
          <ul>
            <li>Choose DC/AC isolators, overcurrent devices, and cables for system voltage, current, fault level, temperature, installation method, and manufacturer limits.</li>
            <li>Verify polarity, protective earthing/bonding, cable terminations, battery ventilation and temperature conditions before energizing.</li>
            <li>Follow local electrical regulations, equipment instructions, and the applicable current edition of IEC 62548-1 for PV array design.</li>
          </ul>
          <p className="solarSafetyNotice">
            This checklist is educational, not an installation design or sign-off.
            Electrical work must comply with local codes and be performed or
            inspected by qualified personnel.
          </p>
        </details>
      </article>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min: string;
  max?: string;
  step: string;
}) {
  return (
    <label className="fieldLabel solarToolField">
      {label}
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function ResultLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="solarResultLine">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
