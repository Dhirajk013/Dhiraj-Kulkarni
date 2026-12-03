import React, { useEffect, useState } from 'react';
import { CircuitParams, RLSimulationResult } from '../types/circuit';
import { formatResistance } from '../utils/rlPhysics';

interface WaveformAndPhasorProps {
  params: CircuitParams;
  sim: RLSimulationResult;
  isRunning: boolean;
}

export const WaveformAndPhasor: React.FC<WaveformAndPhasorProps> = ({
  params,
  sim,
  isRunning,
}) => {
  const [phaseOffset, setPhaseOffset] = useState(0);

  useEffect(() => {
    if (!isRunning) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      // Smooth visual sweep speed proportional to log of frequency so both 50 Hz and 1000 Hz are readable
      const visualOmega = 2.4 + Math.log10(Math.max(1, params.frequencyHz)) * 0.9;
      setPhaseOffset((prev) => (prev + dt * visualOmega) % (Math.PI * 2));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, params.frequencyHz]);

  const width = 420;
  const height = 140;
  const midY = height / 2;
  const ampV = 46;
  const ampI = 34;

  const lagRad = (sim.phaseLagDeg * Math.PI) / 180;
  const sourcePhaseRad = (params.phaseDeg * Math.PI) / 180;

  const buildWavePath = (amplitude: number, shiftRad: number) => {
    const points: string[] = [];
    const samples = 84;
    for (let i = 0; i <= samples; i++) {
      const x = (i / samples) * width;
      const theta = (i / samples) * Math.PI * 4 + sourcePhaseRad - phaseOffset + shiftRad;
      const y = midY - Math.sin(theta) * amplitude;
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return points.join(' ');
  };

  const voltagePath = buildWavePath(ampV, 0);
  const currentPath = buildWavePath(ampI, -lagRad);

  const formattedXL = formatResistance(sim.inductiveReactanceOhms);
  const formattedZ = formatResistance(sim.impedanceOhms);

  // Impedance triangle coordinates
  const triScale = 70;
  const rNorm = sim.impedanceOhms > 0 ? (params.resistanceOhms / sim.impedanceOhms) * triScale : triScale;
  const xlNorm = sim.impedanceOhms > 0 ? (sim.inductiveReactanceOhms / sim.impedanceOhms) * triScale : 0;

  return (
    <div className="bg-white border border-slate-300 rounded-md p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-200">
        <div className="text-xs font-semibold text-slate-900">
          Oscilloscope & Impedance Phasor Analysis
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-blue-600" />
            v(t) Source
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-rose-600" />
            i(t) Current (lags {sim.phaseLagDeg.toFixed(2)}°)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Dual-Channel Oscilloscope Plot */}
        <div className="md:col-span-8 bg-[#090D0B] border border-slate-700 rounded p-2">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-32">
            {/* Graticule Grid */}
            {[0.25, 0.5, 0.75].map((frac) => (
              <line
                key={`h-${frac}`}
                x1={0}
                y1={height * frac}
                x2={width}
                y2={height * frac}
                stroke={frac === 0.5 ? '#334155' : '#1E293B'}
                strokeWidth={1}
                strokeDasharray={frac === 0.5 ? undefined : '3 3'}
              />
            ))}
            {[0.25, 0.5, 0.75].map((frac) => (
              <line
                key={`v-${frac}`}
                x1={width * frac}
                y1={0}
                x2={width * frac}
                y2={height}
                stroke="#1E293B"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            ))}

            {/* Curves */}
            <path d={voltagePath} fill="none" stroke="#38BDF8" strokeWidth={2} />
            <path
              d={currentPath}
              fill="none"
              stroke={isRunning ? '#FB7185' : '#64748B'}
              strokeWidth={2}
              strokeDasharray={isRunning ? undefined : '4 3'}
            />
          </svg>
        </div>

        {/* Impedance Triangle & Key Calculated Values */}
        <div className="md:col-span-4 flex items-center gap-3">
          <svg viewBox="0 0 110 96" className="w-24 h-24 shrink-0 bg-slate-50 border border-slate-200 rounded p-1">
            {/* Base R */}
            <line x1={16} y1={78} x2={16 + rNorm} y2={78} stroke="#0F172A" strokeWidth={2} />
            {/* Vertical X_L */}
            <line
              x1={16 + rNorm}
              y1={78}
              x2={16 + rNorm}
              y2={Math.max(12, 78 - xlNorm)}
              stroke="#2563EB"
              strokeWidth={2}
            />
            {/* Hypotenuse Z */}
            <line
              x1={16}
              y1={78}
              x2={16 + rNorm}
              y2={Math.max(12, 78 - xlNorm)}
              stroke="#DC2626"
              strokeWidth={2}
            />
            <text x={16 + rNorm / 2} y={90} textAnchor="middle" className="font-mono text-[9px] fill-slate-700">
              R
            </text>
            <text x={16 + rNorm + 6} y={78 - xlNorm / 2} className="font-mono text-[9px] fill-blue-700">
              XL
            </text>
            <text x={14 + rNorm / 2} y={Math.max(18, 72 - xlNorm / 2)} className="font-mono text-[9px] fill-rose-700">
              Z
            </text>
          </svg>

          <dl className="flex-1 space-y-1 text-xs font-mono tabular-nums">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">X_L:</dt>
              <dd className="font-semibold text-slate-900">
                {formattedXL.value} {formattedXL.unit}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">|Z|:</dt>
              <dd className="font-semibold text-slate-900">
                {formattedZ.value} {formattedZ.unit}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Phase φ:</dt>
              <dd className="font-semibold text-slate-900">{sim.phaseLagDeg.toFixed(2)}°</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">PF cos(φ):</dt>
              <dd className="font-semibold text-slate-900">{sim.powerFactor.toFixed(4)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};
