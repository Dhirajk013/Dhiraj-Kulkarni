import {
  CircuitParams,
  MeterMode,
  MultimeterConfig,
  RLSimulationResult,
} from '../types/circuit';

export const DEFAULT_CIRCUIT_PARAMS: CircuitParams = {
  voltageVrms: 220,
  frequencyHz: 50,
  phaseDeg: 0,
  resistanceOhms: 120_000, // 120 kΩ
  inductanceHenry: 0.01,   // 10 mH
};

export function solveRLCircuit(
  params: CircuitParams,
  isRunning: boolean,
  isCircuitComplete = true
): RLSimulationResult {
  const f = Math.max(0.1, params.frequencyHz);
  const v = Math.max(0, params.voltageVrms);
  const r = Math.max(0.01, params.resistanceOhms);
  const l = Math.max(0, params.inductanceHenry);

  const inductiveReactanceOhms = 2 * Math.PI * f * l;
  const impedanceOhms = Math.sqrt(r * r + inductiveReactanceOhms * inductiveReactanceOhms);
  const currentAmps = isCircuitComplete && impedanceOhms > 0 ? v / impedanceOhms : 0;
  const currentMilliAmps = currentAmps * 1000;
  const phaseLagRad = Math.atan2(inductiveReactanceOhms, r);
  const phaseLagDeg = (phaseLagRad * 180) / Math.PI;
  const powerFactor = Math.cos(phaseLagRad);

  const resistorVoltageVrms = currentAmps * r;
  const inductorVoltageVrms = currentAmps * inductiveReactanceOhms;
  const realPowerWatts = currentAmps * currentAmps * r;
  const reactivePowerVar = currentAmps * currentAmps * inductiveReactanceOhms;
  const apparentPowerVA = v * currentAmps;

  let status: RLSimulationResult['status'] = 'stopped';
  if (isRunning) {
    // Flag high current > 10 A as overload condition for educational safety cue
    status = currentAmps > 10 ? 'overload' : 'running';
  }

  return {
    inductiveReactanceOhms,
    impedanceOhms,
    currentAmps,
    currentMilliAmps,
    phaseLagDeg,
    powerFactor,
    resistorVoltageVrms,
    inductorVoltageVrms,
    realPowerWatts,
    reactivePowerVar,
    apparentPowerVA,
    status,
  };
}

export interface MeterDisplayReading {
  valueText: string;
  unitText: string;
  subLabel: string;
  isWarning: boolean;
}

export function getMultimeterReading(
  meter: MultimeterConfig,
  params: CircuitParams,
  sim: RLSimulationResult,
  isRunning: boolean,
  isCircuitComplete = true
): MeterDisplayReading {
  const mode = meter.mode;

  if (!isCircuitComplete && isRunning) {
    return {
      valueText: mode === 'AC_CURRENT' ? '0.000' : '0.00',
      unitText: mode === 'AC_CURRENT' ? 'mA' : mode === 'AC_VOLTAGE' ? 'V' : mode === 'RESISTANCE' ? 'Ω' : 'dB',
      subLabel: 'Open Circuit',
      isWarning: true,
    };
  }

  // Parallel meter (XMM1)
  if (meter.connectionType === 'parallel') {
    let targetVoltage = params.voltageVrms;
    let targetLabel = 'Across V1 (Source)';
    let targetImpedance = sim.impedanceOhms;

    if (meter.probeTarget === 'RESISTOR') {
      targetVoltage = sim.resistorVoltageVrms;
      targetLabel = 'Across R1';
      targetImpedance = params.resistanceOhms;
    } else if (meter.probeTarget === 'INDUCTOR') {
      targetVoltage = sim.inductorVoltageVrms;
      targetLabel = 'Across L1';
      targetImpedance = sim.inductiveReactanceOhms;
    }

    if (!isRunning && mode !== 'RESISTANCE') {
      return {
        valueText: '0.000',
        unitText: mode === 'AC_VOLTAGE' ? 'V' : mode === 'AC_CURRENT' ? 'A' : 'dB',
        subLabel: `${targetLabel} · Standby`,
        isWarning: false,
      };
    }

    if (mode === 'AC_VOLTAGE') {
      const formatted = formatVoltageCompact(targetVoltage);
      return {
        valueText: formatted.value,
        unitText: formatted.unit,
        subLabel: `${targetLabel} · AC RMS`,
        isWarning: false,
      };
    }

    if (mode === 'AC_CURRENT') {
      // Putting an ammeter in parallel across a live voltage source causes a short/overload
      return {
        valueText: 'OVERLOAD',
        unitText: 'A',
        subLabel: 'Short Circuit! Use Series for Current',
        isWarning: true,
      };
    }

    if (mode === 'RESISTANCE') {
      if (isRunning) {
        return {
          valueText: 'ERR',
          unitText: 'Ω',
          subLabel: 'Stop simulation to measure Ω safely',
          isWarning: true,
        };
      }
      const formatted = formatResistance(targetImpedance);
      return {
        valueText: formatted.value,
        unitText: formatted.unit,
        subLabel: `${targetLabel} · Equivalent Z`,
        isWarning: false,
      };
    }

    if (mode === 'DECIBEL') {
      if (targetVoltage <= 0.000001) {
        return { valueText: '-∞', unitText: 'dBV', subLabel: targetLabel, isWarning: false };
      }
      const dbv = 20 * Math.log10(targetVoltage);
      return {
        valueText: dbv.toFixed(2),
        unitText: 'dBV',
        subLabel: `${targetLabel} · Ref 1 Vrms`,
        isWarning: false,
      };
    }
  }

  // Series meter (XMM2)
  if (!isRunning && mode !== 'RESISTANCE') {
    return {
      valueText: '0.000',
      unitText: mode === 'AC_CURRENT' ? 'mA' : mode === 'AC_VOLTAGE' ? 'V' : 'dB',
      subLabel: 'Series Loop · Standby',
      isWarning: false,
    };
  }

  if (mode === 'AC_CURRENT') {
    const formatted = formatCurrent(sim.currentAmps);
    return {
      valueText: formatted.value,
      unitText: formatted.unit,
      subLabel: 'Series Loop · AC RMS',
      isWarning: sim.status === 'overload',
    };
  }

  if (mode === 'AC_VOLTAGE') {
    // Ideal ammeter in series has ~0V drop; in voltmeter mode in series, high Z sees full source voltage
    const formatted = formatVoltageCompact(params.voltageVrms);
    return {
      valueText: formatted.value,
      unitText: formatted.unit,
      subLabel: 'High-Z Series Open · Source V',
      isWarning: false,
    };
  }

  if (mode === 'RESISTANCE') {
    if (isRunning) {
      return {
        valueText: 'ERR',
        unitText: 'Ω',
        subLabel: 'Stop simulation to measure Ω safely',
        isWarning: true,
      };
    }
    const formatted = formatResistance(sim.impedanceOhms);
    return {
      valueText: formatted.value,
      unitText: formatted.unit,
      subLabel: 'Series Loop Impedance |Z|',
      isWarning: false,
    };
  }

  // DECIBEL for current loop (dBmA relative to 1 mA or dBV)
  if (sim.currentMilliAmps <= 0.000001) {
    return { valueText: '-∞', unitText: 'dBmA', subLabel: 'Series Loop', isWarning: false };
  }
  const dbma = 20 * Math.log10(sim.currentMilliAmps);
  return {
    valueText: dbma.toFixed(2),
    unitText: 'dBmA',
    subLabel: 'Series Loop · Ref 1 mA',
    isWarning: false,
  };
}

export function formatVoltageCompact(volts: number): { value: string; unit: string } {
  if (Math.abs(volts) >= 1000) {
    return { value: (volts / 1000).toFixed(3), unit: 'kV' };
  }
  if (Math.abs(volts) < 1 && volts > 0) {
    return { value: (volts * 1000).toFixed(2), unit: 'mV' };
  }
  // Exact 220 displays cleanly as 220.000 V or 220 V
  if (Math.abs(volts - Math.round(volts)) < 0.0005) {
    return { value: Math.round(volts).toString(), unit: 'V' };
  }
  return { value: volts.toFixed(2), unit: 'V' };
}

export function formatCurrent(amps: number): { value: string; unit: string } {
  if (amps >= 1) {
    return { value: amps.toFixed(3), unit: 'A' };
  }
  if (amps >= 0.001) {
    return { value: (amps * 1000).toFixed(3), unit: 'mA' };
  }
  return { value: (amps * 1_000_000).toFixed(2), unit: 'µA' };
}

export function formatResistance(ohms: number): { value: string; unit: string } {
  if (ohms >= 1_000_000) {
    return { value: trimTrailingZero((ohms / 1_000_000).toFixed(2)), unit: 'MΩ' };
  }
  if (ohms >= 1000) {
    return { value: trimTrailingZero((ohms / 1000).toFixed(2)), unit: 'kΩ' };
  }
  return { value: trimTrailingZero(ohms.toFixed(2)), unit: 'Ω' };
}

export function formatInductance(henrys: number): { value: string; unit: string } {
  if (henrys >= 1) {
    return { value: trimTrailingZero(henrys.toFixed(3)), unit: 'H' };
  }
  if (henrys >= 0.001) {
    return { value: trimTrailingZero((henrys * 1000).toFixed(2)), unit: 'mH' };
  }
  return { value: trimTrailingZero((henrys * 1_000_000).toFixed(1)), unit: 'µH' };
}

function trimTrailingZero(numStr: string): string {
  return numStr.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

export const METER_MODE_LABELS: Record<MeterMode, string> = {
  AC_VOLTAGE: 'AC Voltage',
  AC_CURRENT: 'AC Current',
  RESISTANCE: 'Resistance',
  DECIBEL: 'Decibel',
};
