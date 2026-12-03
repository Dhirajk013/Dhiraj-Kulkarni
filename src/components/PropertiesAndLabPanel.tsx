import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  HelpCircle,
  RotateCcw,
  Sliders,
  Trophy,
  Zap,
} from 'lucide-react';
import { CHALLENGES } from '../data/challenges';
import {
  ChallengeId,
  CircuitParams,
  ComponentId,
  MultimeterConfig,
  RLSimulationResult,
  WireConnectionState,
} from '../types/circuit';
import {
  formatCurrent,
  formatInductance,
  formatResistance,
  formatVoltageCompact,
} from '../utils/rlPhysics';
import { AppMode } from './MenuBar';

interface PropertiesAndLabPanelProps {
  appMode: AppMode;
  params: CircuitParams;
  sim: RLSimulationResult;
  isRunning: boolean;
  selectedComponent: ComponentId | null;
  xmm1: MultimeterConfig;
  xmm2: MultimeterConfig;
  wires: WireConnectionState;
  activeChallengeId: ChallengeId;
  completedChallenges: ChallengeId[];
  score: number;
  identifyStep: 'find_resistor' | 'find_inductor' | 'done';
  challengeFeedback: { type: 'success' | 'error' | 'info'; message: string } | null;
  onSwitchMode: (mode: AppMode) => void;
  onUpdateParams: (patch: Partial<CircuitParams>) => void;
  onResetCircuit: () => void;
  onSelectChallenge: (id: ChallengeId) => void;
  onResetWiresForChallenge: () => void;
  onAutoWireAll: () => void;
  onVerifyInstruments: () => void;
  onVerifyCalculation: (enteredMilliAmps: string) => void;
  onVerifyTuneTarget: () => void;
  onStartSimulation: () => void;
}

export const PropertiesAndLabPanel: React.FC<PropertiesAndLabPanelProps> = ({
  appMode,
  params,
  sim,
  isRunning,
  selectedComponent,
  xmm1,
  xmm2,
  wires,
  activeChallengeId,
  completedChallenges,
  score,
  identifyStep,
  challengeFeedback,
  onSwitchMode,
  onUpdateParams,
  onResetCircuit,
  onSelectChallenge,
  onResetWiresForChallenge,
  onAutoWireAll,
  onVerifyInstruments,
  onVerifyCalculation,
  onVerifyTuneTarget,
  onStartSimulation,
}) => {
  const [resUnit, setResUnit] = useState<'OHM' | 'KOHM' | 'MOHM'>('KOHM');
  const [indUnit, setIndUnit] = useState<'MH' | 'H'>('MH');
  const [showHint, setShowHint] = useState(false);
  const [calcInput, setCalcInput] = useState('');

  const activeChallenge =
    CHALLENGES.find((c) => c.id === activeChallengeId) ?? CHALLENGES[0];

  // Unit conversions for R1 display/input
  const rDisplayValue =
    resUnit === 'OHM'
      ? params.resistanceOhms
      : resUnit === 'KOHM'
        ? params.resistanceOhms / 1000
        : params.resistanceOhms / 1_000_000;

  const handleResistanceChange = (val: number) => {
    if (Number.isNaN(val) || val <= 0) return;
    const multiplier = resUnit === 'OHM' ? 1 : resUnit === 'KOHM' ? 1000 : 1_000_000;
    onUpdateParams({ resistanceOhms: Math.min(10_000_000, Math.max(1, val * multiplier)) });
  };

  // Unit conversions for L1 display/input
  const lDisplayValue =
    indUnit === 'MH' ? params.inductanceHenry * 1000 : params.inductanceHenry;

  const handleInductanceChange = (val: number) => {
    if (Number.isNaN(val) || val < 0) return;
    const multiplier = indUnit === 'MH' ? 0.001 : 1;
    onUpdateParams({ inductanceHenry: Math.min(20, Math.max(0.0001, val * multiplier)) });
  };

  const formattedI = formatCurrent(sim.currentAmps);
  const formattedR = formatResistance(params.resistanceOhms);
  const formattedL = formatInductance(params.inductanceHenry);
  const formattedZ = formatResistance(sim.impedanceOhms);
  const formattedXL = formatResistance(sim.inductiveReactanceOhms);
  const formattedVR = formatVoltageCompact(sim.resistorVoltageVrms);
  const formattedVL = formatVoltageCompact(sim.inductorVoltageVrms);

  const wireCount = Object.values(wires).filter(Boolean).length;
  const isCompleted = completedChallenges.includes(activeChallenge.id);

  return (
    <aside className="bg-white border border-slate-300 rounded-md flex flex-col overflow-hidden">
      {/* Segmented Mode Header */}
      <div className="p-2 bg-slate-100 border-b border-slate-300 flex items-center gap-1">
        <button
          type="button"
          onClick={() => onSwitchMode('sandbox')}
          className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
            appMode === 'sandbox'
              ? 'bg-white text-slate-900 shadow-xs border border-slate-300'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Component Controls</span>
        </button>
        <button
          type="button"
          onClick={() => onSwitchMode('challenge')}
          className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
            appMode === 'challenge'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Challenges ({completedChallenges.length}/{CHALLENGES.length})</span>
        </button>
      </div>

      {/* PANEL 1: COMPONENT CONTROLS & LIVE TELEMETRY */}
      {appMode === 'sandbox' ? (
        <div className="p-4 space-y-5 overflow-y-auto flex-1">
          {/* V1 Controls */}
          <div
            className={`space-y-3 pb-4 border-b border-slate-200 ${
              selectedComponent === 'V1' ? 'ring-1 ring-blue-500/40 rounded p-2.5 bg-blue-50/30' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">AC Voltage Source (V1)</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {params.voltageVrms} V · {params.frequencyHz} Hz · {params.phaseDeg}°
              </span>
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="v1-voltage" className="text-slate-600 font-medium">
                    Voltage (RMS)
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      id="v1-voltage"
                      type="number"
                      min={1}
                      max={500}
                      step={1}
                      value={params.voltageVrms}
                      onChange={(e) =>
                        onUpdateParams({
                          voltageVrms: Math.min(500, Math.max(1, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-16 px-1.5 py-0.5 text-right text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">V</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="AC Voltage RMS slider"
                  min={1}
                  max={500}
                  step={1}
                  value={params.voltageVrms}
                  onChange={(e) => onUpdateParams({ voltageVrms: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="v1-freq" className="text-slate-600 font-medium">
                    Frequency
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      id="v1-freq"
                      type="number"
                      min={1}
                      max={10000}
                      step={1}
                      value={params.frequencyHz}
                      onChange={(e) =>
                        onUpdateParams({
                          frequencyHz: Math.min(10000, Math.max(1, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-16 px-1.5 py-0.5 text-right text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">Hz</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="AC Frequency slider"
                  min={1}
                  max={2000}
                  step={1}
                  value={Math.min(2000, params.frequencyHz)}
                  onChange={(e) => onUpdateParams({ frequencyHz: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label htmlFor="v1-phase" className="text-slate-600 font-medium">
                  Phase Angle
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id="v1-phase"
                    type="number"
                    min={-180}
                    max={180}
                    step={5}
                    value={params.phaseDeg}
                    onChange={(e) =>
                      onUpdateParams({
                        phaseDeg: Math.min(180, Math.max(-180, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-16 px-1.5 py-0.5 text-right text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                  <span className="text-xs font-mono text-slate-500">°</span>
                </div>
              </div>
            </div>
          </div>

          {/* R1 Controls */}
          <div
            className={`space-y-2.5 pb-4 border-b border-slate-200 ${
              selectedComponent === 'R1' ? 'ring-1 ring-blue-500/40 rounded p-2.5 bg-blue-50/30' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">Resistor (R1)</h3>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                {formattedR.value} {formattedR.unit}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                aria-label="Resistor value"
                min={0.1}
                step={resUnit === 'OHM' ? 10 : 1}
                value={Number(rDisplayValue.toFixed(3))}
                onChange={(e) => handleResistanceChange(Number(e.target.value))}
                className="flex-1 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
              />
              <div className="flex border border-slate-300 rounded overflow-hidden">
                {(['OHM', 'KOHM', 'MOHM'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setResUnit(unit)}
                    className={`px-2 py-1 text-[11px] font-mono font-semibold cursor-pointer ${
                      resUnit === unit
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {unit === 'OHM' ? 'Ω' : unit === 'KOHM' ? 'kΩ' : 'MΩ'}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              aria-label="Resistance slider"
              min={resUnit === 'OHM' ? 10 : 1}
              max={resUnit === 'OHM' ? 1000 : resUnit === 'KOHM' ? 500 : 10}
              step={resUnit === 'MOHM' ? 0.1 : 1}
              value={Math.min(
                resUnit === 'OHM' ? 1000 : resUnit === 'KOHM' ? 500 : 10,
                Math.max(resUnit === 'OHM' ? 10 : 1, rDisplayValue)
              )}
              onChange={(e) => handleResistanceChange(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          {/* L1 Controls */}
          <div
            className={`space-y-2.5 pb-4 border-b border-slate-200 ${
              selectedComponent === 'L1' ? 'ring-1 ring-blue-500/40 rounded p-2.5 bg-blue-50/30' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">Inductor (L1)</h3>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                {formattedL.value} {formattedL.unit}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                aria-label="Inductor value"
                min={0.1}
                step={indUnit === 'MH' ? 1 : 0.01}
                value={Number(lDisplayValue.toFixed(4))}
                onChange={(e) => handleInductanceChange(Number(e.target.value))}
                className="flex-1 px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
              />
              <div className="flex border border-slate-300 rounded overflow-hidden">
                {(['MH', 'H'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setIndUnit(unit)}
                    className={`px-2.5 py-1 text-[11px] font-mono font-semibold cursor-pointer ${
                      indUnit === unit
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {unit === 'MH' ? 'mH' : 'H'}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              aria-label="Inductance slider"
              min={indUnit === 'MH' ? 1 : 0.01}
              max={indUnit === 'MH' ? 1000 : 5}
              step={indUnit === 'MH' ? 1 : 0.01}
              value={Math.min(
                indUnit === 'MH' ? 1000 : 5,
                Math.max(indUnit === 'MH' ? 1 : 0.01, lDisplayValue)
              )}
              onChange={(e) => handleInductanceChange(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          {/* Live Calculated Circuit Readout Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">Real-Time Circuit Analysis</h3>
              <button
                type="button"
                onClick={onResetCircuit}
                className="text-[11px] text-blue-600 hover:underline font-medium flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Defaults
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded p-3">
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Reactance (X_L)</dt>
                <dd className="font-semibold text-slate-900">
                  {formattedXL.value} {formattedXL.unit}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Impedance (|Z|)</dt>
                <dd className="font-semibold text-slate-900">
                  {formattedZ.value} {formattedZ.unit}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Loop Current (I)</dt>
                <dd className="font-semibold text-blue-700">
                  {isRunning ? `${formattedI.value} ${formattedI.unit}` : '0.000 mA'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Phase Lag (φ)</dt>
                <dd className="font-semibold text-slate-900">{sim.phaseLagDeg.toFixed(3)}°</dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Drop across R1 (V_R)</dt>
                <dd className="font-semibold text-slate-900">
                  {isRunning ? `${formattedVR.value} ${formattedVR.unit}` : '0 V'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-sans text-slate-500">Drop across L1 (V_L)</dt>
                <dd className="font-semibold text-slate-900">
                  {isRunning ? `${formattedVL.value} ${formattedVL.unit}` : '0 V'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        /* PANEL 2: INTERACTIVE LEARNING CHALLENGES */
        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {/* Score & Challenge Step Strip */}
          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200">
            <span className="font-semibold text-slate-900">
              Score: <span className="font-mono tabular-nums text-blue-700">{score} pts</span>
            </span>
            <div className="flex items-center gap-1">
              {CHALLENGES.map((c) => {
                const done = completedChallenges.includes(c.id);
                const current = c.id === activeChallengeId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setShowHint(false);
                      onSelectChallenge(c.id);
                    }}
                    title={c.title}
                    className={`w-7 h-7 rounded text-xs font-mono font-bold border transition-colors cursor-pointer ${
                      current
                        ? 'bg-blue-600 text-white border-blue-700'
                        : done
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {c.order}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Challenge Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 font-mono">
              <span>
                Challenge {activeChallenge.order} of {CHALLENGES.length}
              </span>
              <span>+{activeChallenge.points} pts</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 leading-snug">
              {activeChallenge.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {activeChallenge.objective}
            </p>

            {isCompleted && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 pt-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Completed · {activeChallenge.points} pts earned</span>
              </div>
            )}
          </div>

          {/* Challenge-Specific Interactive Workspace */}
          <div className="bg-slate-50 border border-slate-200 rounded p-3 space-y-3">
            {activeChallenge.id === 'identify_components' && (
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-slate-800">Identification Progress:</div>
                <div className="flex items-center gap-2">
                  {identifyStep === 'find_inductor' || identifyStep === 'done' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                  <span className="text-slate-700">
                    1. Click the <strong>Resistor (R1)</strong> on the schematic
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {identifyStep === 'done' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle
                      className={`w-4 h-4 shrink-0 ${
                        identifyStep === 'find_inductor' ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                  )}
                  <span className="text-slate-700">
                    2. Click the <strong>Inductor (L1)</strong> on the schematic
                  </span>
                </div>
              </div>
            )}

            {activeChallenge.id === 'connect_circuit' && (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">
                    Connections Placed: <span className="font-mono tabular-nums">{wireCount}/6</span>
                  </span>
                  <button
                    type="button"
                    onClick={onResetWiresForChallenge}
                    className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    Clear Wires
                  </button>
                </div>
                <ul className="space-y-1 text-[11px] font-mono text-slate-700">
                  {[
                    ['v1ToXmm2', 'V1 (+) → XMM2 (+)'],
                    ['xmm2ToR1', 'XMM2 (−) → R1'],
                    ['r1ToL1', 'R1 → L1'],
                    ['l1ToGnd', 'L1 → Ground Rail'],
                    ['v1ToGnd', 'V1 (−) → GND (0V)'],
                    ['xmm1Parallel', 'XMM1 Parallel Across V1'],
                  ].map(([key, label]) => {
                    const ok = wires[key as keyof WireConnectionState];
                    return (
                      <li key={key} className="flex items-center gap-2">
                        {ok ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ul>
                {wireCount < 6 && (
                  <button
                    type="button"
                    onClick={onAutoWireAll}
                    className="w-full py-1.5 px-3 text-xs font-medium bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Auto-Connect Remaining Wires
                  </button>
                )}
              </div>
            )}

            {activeChallenge.id === 'select_instruments' && (
              <div className="space-y-2.5 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {xmm1.mode === 'AC_VOLTAGE' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>XMM1 set to AC Voltage (V~)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {xmm2.mode === 'AC_CURRENT' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>XMM2 set to AC Current (A~)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isRunning ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>Simulation Running</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  {!isRunning && (
                    <button
                      type="button"
                      onClick={onStartSimulation}
                      className="flex-1 py-1.5 px-3 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer"
                    >
                      Start Simulation
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onVerifyInstruments}
                    className="flex-1 py-1.5 px-3 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
                  >
                    Verify Setup
                  </button>
                </div>
              </div>
            )}

            {activeChallenge.id === 'calculate_current' && (
              <div className="space-y-2.5 text-xs">
                <div className="font-mono text-[11px] text-slate-700 bg-white border border-slate-200 rounded p-2 space-y-0.5">
                  <div>V1 = 220 Vrms · f = 50 Hz</div>
                  <div>R1 = 120 kΩ · L1 = 10 mH</div>
                </div>
                <label htmlFor="calc-ma" className="block font-semibold text-slate-800">
                  Enter calculated current I (in mA):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="calc-ma"
                    type="number"
                    step="0.001"
                    placeholder="e.g. 1.833"
                    value={calcInput}
                    onChange={(e) => setCalcInput(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                  <span className="text-xs font-mono font-semibold text-slate-600">mA</span>
                </div>
                <button
                  type="button"
                  onClick={() => onVerifyCalculation(calcInput)}
                  className="w-full py-1.5 px-3 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
                >
                  Check & Run Simulation
                </button>
              </div>
            )}

            {activeChallenge.id === 'tune_circuit' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between font-mono tabular-nums bg-white border border-slate-200 rounded p-2">
                  <span className="text-slate-600">Current I:</span>
                  <span
                    className={`font-bold ${
                      isRunning && sim.currentMilliAmps >= 9.5 && sim.currentMilliAmps <= 10.5
                        ? 'text-emerald-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {isRunning ? `${sim.currentMilliAmps.toFixed(3)} mA` : '0.000 mA (Stopped)'}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600 font-medium">Adjust R1 (kΩ)</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {(params.resistanceOhms / 1000).toFixed(1)} kΩ
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Tune resistance in kOhms"
                    min={1}
                    max={150}
                    step={0.5}
                    value={Math.min(150, Math.max(1, params.resistanceOhms / 1000))}
                    onChange={(e) =>
                      onUpdateParams({ resistanceOhms: Number(e.target.value) * 1000 })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                <div className="flex gap-2">
                  {!isRunning && (
                    <button
                      type="button"
                      onClick={onStartSimulation}
                      className="flex-1 py-1.5 px-3 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer"
                    >
                      Start Simulation
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onVerifyTuneTarget}
                    className="flex-1 py-1.5 px-3 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Verify 10 mA Target
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Hint Toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="text-xs font-medium text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showHint ? 'Hide Hint' : 'Show Formula / Hint'}</span>
            </button>
            {showHint && (
              <p className="mt-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded p-2.5 leading-relaxed">
                {activeChallenge.hint}
              </p>
            )}
          </div>

          {/* Challenge Feedback Banner */}
          {challengeFeedback && (
            <div
              className={`text-xs rounded border p-2.5 font-medium ${
                challengeFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : challengeFeedback.type === 'error'
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-blue-50 border-blue-300 text-blue-800'
              }`}
            >
              {challengeFeedback.message}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
