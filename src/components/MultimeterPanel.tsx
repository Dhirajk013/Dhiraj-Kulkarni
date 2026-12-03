import React from 'react';
import {
  CircuitParams,
  MeterMode,
  MultimeterConfig,
  ProbeTarget,
  RLSimulationResult,
} from '../types/circuit';
import { getMultimeterReading } from '../utils/rlPhysics';

interface MultimeterPanelProps {
  meter: MultimeterConfig;
  params: CircuitParams;
  sim: RLSimulationResult;
  isRunning: boolean;
  isCircuitComplete: boolean;
  isFocused: boolean;
  onModeChange: (meterId: 'XMM1' | 'XMM2', mode: MeterMode) => void;
  onProbeChange: (meterId: 'XMM1' | 'XMM2', target: ProbeTarget) => void;
  onFocus: (meterId: 'XMM1' | 'XMM2') => void;
}

const MODE_BUTTONS: Array<{ mode: MeterMode; shortSymbol: string; label: string }> = [
  { mode: 'AC_VOLTAGE', shortSymbol: 'V~', label: 'AC Voltage' },
  { mode: 'AC_CURRENT', shortSymbol: 'A~', label: 'AC Current' },
  { mode: 'RESISTANCE', shortSymbol: 'Ω', label: 'Resistance' },
  { mode: 'DECIBEL', shortSymbol: 'dB', label: 'Decibel' },
];

export const MultimeterPanel: React.FC<MultimeterPanelProps> = ({
  meter,
  params,
  sim,
  isRunning,
  isCircuitComplete,
  isFocused,
  onModeChange,
  onProbeChange,
  onFocus,
}) => {
  const reading = getMultimeterReading(meter, params, sim, isRunning, isCircuitComplete);

  return (
    <section
      onClick={() => onFocus(meter.id)}
      aria-label={`Digital Multimeter ${meter.id}`}
      className={`bg-slate-200 border rounded-md overflow-hidden transition-colors ${
        isFocused ? 'border-blue-600 ring-1 ring-blue-600/30' : 'border-slate-300'
      }`}
    >
      {/* Classic Multisim Instrument Window Title Bar */}
      <div
        className={`flex items-center justify-between px-3 py-1.5 text-xs font-semibold ${
          isFocused ? 'bg-blue-700 text-white' : 'bg-slate-700 text-slate-100'
        }`}
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="font-mono">{meter.id}</span>
          <span aria-hidden="true">·</span>
          <span>{meter.connectionType === 'parallel' ? 'Parallel Voltmeter' : 'Series Ammeter'}</span>
        </div>
        <span className="text-[11px] font-mono opacity-85 whitespace-nowrap">
          {meter.connectionType === 'parallel' ? 'SHUNT' : 'SERIES'}
        </span>
      </div>

      {/* Instrument Faceplate */}
      <div className="p-3 space-y-2.5">
        {/* Black Digital LCD Display */}
        <div className="bg-[#090D0B] border border-slate-700 rounded px-3 py-2.5 shadow-inner">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
            <span>{reading.subLabel}</span>
            <span>{isRunning ? 'AC RMS' : 'HOLD / IDLE'}</span>
          </div>
          <div className="flex items-baseline justify-end gap-2 min-h-[38px]">
            <span
              className={`font-mono text-3xl font-bold tracking-tight tabular-nums ${
                reading.isWarning ? 'text-amber-400' : 'text-emerald-300'
              }`}
            >
              {reading.valueText}
            </span>
            <span
              className={`font-mono text-base font-semibold tabular-nums ${
                reading.isWarning ? 'text-amber-300' : 'text-emerald-200'
              }`}
            >
              {reading.unitText}
            </span>
          </div>
        </div>

        {/* Mode Selector Buttons: AC Voltage, AC Current, Resistance, Decibel */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {MODE_BUTTONS.map((btn) => {
            const active = meter.mode === btn.mode;
            return (
              <button
                key={btn.mode}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onModeChange(meter.id, btn.mode);
                }}
                className={`px-2 py-1.5 rounded text-xs font-medium border transition-colors flex flex-col items-center justify-center leading-tight cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="font-mono font-bold text-[12px]">{btn.shortSymbol}</span>
                <span className="text-[10px] mt-0.5">{btn.label}</span>
              </button>
            );
          })}
        </div>

        {/* Probe Node Selector for Parallel Meter XMM1, or Terminal Info for XMM2 */}
        {meter.connectionType === 'parallel' ? (
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-300/80 text-xs">
            <span className="text-slate-600 font-medium whitespace-nowrap">Probe Across:</span>
            <div className="flex items-center gap-1">
              {(['SOURCE', 'RESISTOR', 'INDUCTOR'] as ProbeTarget[]).map((target) => {
                const label = target === 'SOURCE' ? 'V1' : target === 'RESISTOR' ? 'R1' : 'L1';
                const active = meter.probeTarget === target;
                return (
                  <button
                    key={target}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onProbeChange(meter.id, target);
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-800 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between pt-1 border-t border-slate-300/80 text-[11px] text-slate-600 font-mono">
            <span>Terminals: (+) Node 1 → (−) R1</span>
            <span>In-Line Series</span>
          </div>
        )}
      </div>
    </section>
  );
};
