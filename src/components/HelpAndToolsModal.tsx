import React, { useState } from 'react';
import { X } from 'lucide-react';
import { solveRLCircuit, formatCurrent, formatResistance } from '../utils/rlPhysics';

interface HelpAndToolsModalProps {
  activeModal: 'calculator' | 'help' | null;
  onClose: () => void;
  onApplyToCircuit?: (v: number, f: number, rOhms: number, lHenry: number) => void;
}

export const HelpAndToolsModal: React.FC<HelpAndToolsModalProps> = ({
  activeModal,
  onClose,
  onApplyToCircuit,
}) => {
  const [v, setV] = useState(220);
  const [f, setF] = useState(50);
  const [rKohm, setRKohm] = useState(120);
  const [lMh, setLMh] = useState(10);

  if (!activeModal) return null;

  const calcResult = solveRLCircuit(
    {
      voltageVrms: v,
      frequencyHz: f,
      phaseDeg: 0,
      resistanceOhms: rKohm * 1000,
      inductanceHenry: lMh / 1000,
    },
    true,
    true
  );

  const xl = formatResistance(calcResult.inductiveReactanceOhms);
  const z = formatResistance(calcResult.impedanceOhms);
  const curr = formatCurrent(calcResult.currentAmps);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-300 rounded-md shadow-xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-slate-100 border-b border-slate-300">
          <h2 className="text-sm font-bold text-slate-900">
            {activeModal === 'calculator'
              ? 'RL Impedance & Current Calculator'
              : 'Series RL Circuit Lab Guide'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {activeModal === 'calculator' ? (
          <div className="p-4 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-slate-600 font-medium block">Voltage V (Vrms)</span>
                <input
                  type="number"
                  value={v}
                  onChange={(e) => setV(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 font-medium block">Frequency f (Hz)</span>
                <input
                  type="number"
                  value={f}
                  onChange={(e) => setF(Math.max(0.1, Number(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 font-medium block">Resistance R (kΩ)</span>
                <input
                  type="number"
                  value={rKohm}
                  onChange={(e) => setRKohm(Math.max(0.001, Number(e.target.value) || 0.001))}
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 font-medium block">Inductance L (mH)</span>
                <input
                  type="number"
                  value={lMh}
                  onChange={(e) => setLMh(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded"
                />
              </label>
            </div>

            <dl className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded p-3 font-mono tabular-nums">
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Inductive Reactance (X_L)</dt>
                <dd className="text-sm font-bold text-slate-900">
                  {xl.value} {xl.unit}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Total Impedance (|Z|)</dt>
                <dd className="text-sm font-bold text-slate-900">
                  {z.value} {z.unit}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Loop Current (I)</dt>
                <dd className="text-sm font-bold text-blue-700">
                  {curr.value} {curr.unit}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Phase Angle (φ)</dt>
                <dd className="text-sm font-bold text-slate-900">
                  {calcResult.phaseLagDeg.toFixed(3)}°
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              {onApplyToCircuit && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyToCircuit(v, f, rKohm * 1000, lMh / 1000);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
                >
                  Apply to Schematic
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-3 text-xs text-slate-700 leading-relaxed">
            <p>
              This interactive simulator models a classic <strong>series RL AC circuit</strong>{' '}
              powered by a sinusoidal voltage source (V1 = 220 Vrms, 50 Hz) feeding a 120 kΩ resistor
              (R1) and 10 mH inductor (L1) referenced to ground.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded p-3 font-mono text-[11px] space-y-1">
              <div>X_L = 2 × π × f × L</div>
              <div>|Z| = √(R² + X_L²)</div>
              <div>I = V / |Z|</div>
              <div>φ = arctan(X_L / R)</div>
            </div>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong>XMM1 (Voltmeter)</strong> is wired in parallel across the source (or toggle
                to probe R1 / L1). It reads <strong>220 V</strong> in AC Voltage mode.
              </li>
              <li>
                <strong>XMM2 (Ammeter)</strong> is wired in series inside the main loop. At default
                values, it reads <strong>1.833 mA</strong>.
              </li>
              <li>
                Switch to <strong>Challenge Mode</strong> in the top-right bar to earn points by
                identifying symbols, wiring the schematic, configuring meters, and solving current
                targets.
              </li>
            </ul>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
