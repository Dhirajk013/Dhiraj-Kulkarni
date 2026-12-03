import React from 'react';
import {
  CircuitParams,
  ComponentId,
  MultimeterConfig,
  RLSimulationResult,
  WireConnectionState,
} from '../types/circuit';
import {
  formatInductance,
  formatResistance,
  getMultimeterReading,
} from '../utils/rlPhysics';

interface SchematicCanvasProps {
  params: CircuitParams;
  sim: RLSimulationResult;
  isRunning: boolean;
  showGrid: boolean;
  showLabels: boolean;
  zoom: number;
  selectedComponent: ComponentId | null;
  xmm1: MultimeterConfig;
  xmm2: MultimeterConfig;
  wires: WireConnectionState;
  wireEditMode: boolean;
  identifyMode: boolean;
  identifyStep: 'find_resistor' | 'find_inductor' | 'done';
  onSelectComponent: (id: ComponentId) => void;
  onToggleWire: (wireKey: keyof WireConnectionState) => void;
  onSchematicIdentifyClick: (id: ComponentId) => void;
}

export const SchematicCanvas: React.FC<SchematicCanvasProps> = ({
  params,
  sim,
  isRunning,
  showGrid,
  showLabels,
  zoom,
  selectedComponent,
  xmm1,
  xmm2,
  wires,
  wireEditMode,
  identifyMode,
  identifyStep,
  onSelectComponent,
  onToggleWire,
  onSchematicIdentifyClick,
}) => {
  const isCircuitComplete =
    wires.v1ToXmm2 && wires.xmm2ToR1 && wires.r1ToL1 && wires.l1ToGnd && wires.v1ToGnd;

  const xmm1Reading = getMultimeterReading(xmm1, params, sim, isRunning, isCircuitComplete);
  const xmm2Reading = getMultimeterReading(xmm2, params, sim, isRunning, isCircuitComplete);

  const formattedR = formatResistance(params.resistanceOhms);
  const formattedL = formatInductance(params.inductanceHenry);

  // Flow animation duration inversely scaled gently with current so higher current flows visibly faster
  const flowDurationSec = Math.max(0.35, Math.min(2.4, 1.4 / Math.pow(Math.max(0.0005, sim.currentMilliAmps / 1.833), 0.35)));

  const handleComponentClick = (id: ComponentId) => {
    if (identifyMode) {
      onSchematicIdentifyClick(id);
    } else {
      onSelectComponent(id);
    }
  };

  const renderWireSegment = (
    wireKey: keyof WireConnectionState,
    d: string,
    label: string,
    isAnimatedLoop: boolean
  ) => {
    const connected = wires[wireKey];
    const activeFlow = connected && isRunning && isCircuitComplete && isAnimatedLoop;

    return (
      <g key={wireKey}>
        {/* Invisible wide hit target when in interactive wiring mode */}
        {wireEditMode && (
          <path
            d={d}
            fill="none"
            stroke="transparent"
            strokeWidth={22}
            className="cursor-pointer"
            onClick={() => onToggleWire(wireKey)}
          />
        )}

        {/* Base red copper trace or dashed guide */}
        <path
          d={d}
          fill="none"
          stroke={connected ? '#DC2626' : '#94A3B8'}
          strokeWidth={connected ? 2.6 : 2}
          strokeDasharray={connected ? undefined : '6 5'}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={wireEditMode ? 'cursor-pointer transition-colors' : ''}
          onClick={wireEditMode ? () => onToggleWire(wireKey) : undefined}
        />

        {/* Animated current flow overlay when running */}
        {activeFlow && (
          <path
            d={d}
            fill="none"
            stroke={sim.status === 'overload' ? '#F59E0B' : '#FEF08A'}
            strokeWidth={2.6}
            strokeDasharray="6 26"
            strokeLinecap="round"
            className="animate-current-flow pointer-events-none"
            style={{ ['--flow-duration' as string]: `${flowDurationSec}s` }}
          />
        )}

        {/* Interactive node pill cue only during wiring challenge for unconnected wires */}
        {wireEditMode && !connected && (
          <title>Click to connect: {label}</title>
        )}
      </g>
    );
  };

  // Helper for selection highlight ring
  const selectionClass = (id: ComponentId) =>
    selectedComponent === id
      ? 'stroke-blue-600 fill-blue-50/40'
      : 'stroke-transparent fill-transparent hover:fill-blue-50/25';

  return (
    <div className="relative flex-1 flex flex-col bg-white border border-slate-300 rounded-md overflow-hidden min-h-[430px]">
      {/* Top schematic sheet bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
        <div className="flex items-center gap-2 font-medium">
          <span className="text-slate-900 font-semibold">Design1 — Series RL Schematic</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {params.voltageVrms} Vrms / {params.frequencyHz} Hz / {params.phaseDeg}°
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-500">
          {identifyMode && (
            <span className="text-blue-700 font-sans font-semibold">
              {identifyStep === 'find_resistor'
                ? 'Challenge: Click the Resistor (R1)'
                : identifyStep === 'find_inductor'
                  ? 'Challenge: Click the Inductor (L1)'
                  : 'Components Identified'}
            </span>
          )}
          {wireEditMode && (
            <span className="text-blue-700 font-sans font-semibold">
              Wire Mode: Click dashed traces to connect circuit
            </span>
          )}
          {!identifyMode && !wireEditMode && (
            <span>Click any component or meter to inspect</span>
          )}
        </div>
      </div>

      {/* Main White Dotted-Grid Canvas */}
      <div
        className={`relative flex-1 overflow-auto flex items-center justify-center p-4 ${
          showGrid ? 'multisim-grid' : 'bg-white'
        }`}
      >
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
            transition: 'transform 150ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="w-full max-w-[820px]"
        >
          <svg
            viewBox="0 0 800 460"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Interactive Series RL Circuit Schematic"
          >
            {/* ==================== RED SCHEMATIC WIRES ==================== */}
            {/* 1. V1 top (140, 175) -> Node 1 (140, 100) -> XMM2 left (315, 100) */}
            {renderWireSegment('v1ToXmm2', 'M 140 175 L 140 100 L 315 100', 'V1 (+) to XMM2 (+)', true)}

            {/* 2. XMM2 right (405, 100) -> R1 left (485, 100) */}
            {renderWireSegment('xmm2ToR1', 'M 405 100 L 485 100', 'XMM2 (-) to R1', true)}

            {/* 3. R1 right (575, 100) -> Top-right corner (665, 100) -> L1 top (665, 195) */}
            {renderWireSegment('r1ToL1', 'M 575 100 L 665 100 L 665 195', 'R1 to L1', true)}

            {/* 4. L1 bottom (665, 295) -> Bottom-right (665, 370) -> Bottom GND node (140, 370) */}
            {renderWireSegment('l1ToGnd', 'M 665 295 L 665 370 L 140 370', 'L1 to Ground Rail', true)}

            {/* 5. V1 bottom (140, 275) -> Bottom GND node (140, 370) -> GND symbol (140, 395) */}
            {renderWireSegment('v1ToGnd', 'M 140 275 L 140 395', 'V1 (-) to Ground', true)}

            {/* 6. XMM1 Parallel Voltmeter leads: Node 1 (245, 100) -> XMM1 top (245, 185) and XMM1 bottom (245, 265) -> Bottom rail (245, 370) */}
            {renderWireSegment(
              'xmm1Parallel',
              'M 245 100 L 245 185 M 245 265 L 245 370',
              'XMM1 Parallel Leads across Source',
              false
            )}

            {/* Schematic Junction Dots (Multisim Red Nodes) */}
            {wires.v1ToXmm2 && wires.xmm1Parallel && (
              <circle cx={245} cy={100} r={4.2} fill="#DC2626" />
            )}
            {wires.l1ToGnd && wires.xmm1Parallel && (
              <circle cx={245} cy={370} r={4.2} fill="#DC2626" />
            )}
            {wires.v1ToGnd && wires.l1ToGnd && (
              <circle cx={140} cy={370} r={4.2} fill="#DC2626" />
            )}

            {/* Wire Click Prompts in Wire Edit Mode */}
            {wireEditMode && (
              <g className="pointer-events-none">
                {!wires.v1ToXmm2 && (
                  <g transform="translate(205, 84)">
                    <rect x="-36" y="-10" width="72" height="20" rx="4" fill="#EFF6FF" stroke="#2563EB" />
                    <text textAnchor="middle" y="4" className="text-[10px] font-semibold fill-blue-700">
                      Click to Wire 1
                    </text>
                  </g>
                )}
                {!wires.xmm2ToR1 && (
                  <g transform="translate(445, 84)">
                    <rect x="-36" y="-10" width="72" height="20" rx="4" fill="#EFF6FF" stroke="#2563EB" />
                    <text textAnchor="middle" y="4" className="text-[10px] font-semibold fill-blue-700">
                      Click to Wire 2
                    </text>
                  </g>
                )}
                {!wires.r1ToL1 && (
                  <g transform="translate(625, 84)">
                    <rect x="-36" y="-10" width="72" height="20" rx="4" fill="#EFF6FF" stroke="#2563EB" />
                    <text textAnchor="middle" y="4" className="text-[10px] font-semibold fill-blue-700">
                      Click to Wire 3
                    </text>
                  </g>
                )}
                {!wires.l1ToGnd && (
                  <g transform="translate(430, 354)">
                    <rect x="-36" y="-10" width="72" height="20" rx="4" fill="#EFF6FF" stroke="#2563EB" />
                    <text textAnchor="middle" y="4" className="text-[10px] font-semibold fill-blue-700">
                      Click to Wire 4
                    </text>
                  </g>
                )}
                {!wires.v1ToGnd && (
                  <g transform="translate(140, 326)">
                    <rect x="-36" y="-10" width="72" height="20" rx="4" fill="#EFF6FF" stroke="#2563EB" />
                    <text textAnchor="middle" y="4" className="text-[10px] font-semibold fill-blue-700">
                      Click to Wire 5
                    </text>
                  </g>
                )}
                {!wires.xmm1Parallel && (
                  <g transform="translate(245, 316)">
                    <rect x="-42" y="-10" width="84" height="20" rx="4" fill="#EFF6FF" stroke="#2563EB" />
                    <text textAnchor="middle" y="4" className="text-[10px] font-semibold fill-blue-700">
                      Click Parallel Lead
                    </text>
                  </g>
                )}
              </g>
            )}

            {/* ==================== COMPONENT: V1 (AC VOLTAGE SOURCE) ==================== */}
            <g
              className="cursor-pointer group"
              onClick={() => handleComponentClick('V1')}
            >
              <rect
                x={62}
                y={165}
                width={116}
                height={120}
                rx={6}
                strokeWidth={1.5}
                strokeDasharray={selectedComponent === 'V1' ? '4 2' : undefined}
                className={selectionClass('V1')}
              />
              {/* Lead stubs */}
              <line x1={140} y1={175} x2={140} y2={197} stroke="#1E293B" strokeWidth={2.2} />
              <line x1={140} y1={253} x2={140} y2={275} stroke="#1E293B" strokeWidth={2.2} />
              {/* Polarity +/- */}
              <text x={148} y={192} className="text-[12px] font-mono font-bold fill-slate-700">+</text>
              <text x={148} y={268} className="text-[12px] font-mono font-bold fill-slate-700">−</text>
              {/* Circle body */}
              <circle
                cx={140}
                cy={225}
                r={28}
                fill="#FFFFFF"
                stroke="#1E293B"
                strokeWidth={2.2}
                className="group-hover:stroke-blue-600 transition-colors"
              />
              {/* Sine wave inside AC source */}
              <path
                d="M 122 225 Q 131 209, 140 225 T 158 225"
                fill="none"
                stroke="#1E293B"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
              {/* Multisim Labels */}
              {showLabels && (
                <g className="font-mono text-[11px] fill-slate-800" textAnchor="end">
                  <text x={103} y={208} className="font-bold text-[12px] fill-slate-900">
                    V1
                  </text>
                  <text x={103} y={223}>{params.voltageVrms}Vrms</text>
                  <text x={103} y={237}>{params.frequencyHz}Hz</text>
                  <text x={103} y={251}>{params.phaseDeg}°</text>
                </g>
              )}
            </g>

            {/* ==================== COMPONENT: GND ==================== */}
            <g
              className="cursor-pointer group"
              onClick={() => handleComponentClick('GND')}
            >
              <rect
                x={116}
                y={390}
                width={48}
                height={48}
                rx={6}
                strokeWidth={1.5}
                className={selectionClass('GND')}
              />
              <line x1={140} y1={395} x2={140} y2={410} stroke="#1E293B" strokeWidth={2.2} />
              <line x1={124} y1={410} x2={156} y2={410} stroke="#1E293B" strokeWidth={2.4} />
              <line x1={130} y1={417} x2={150} y2={417} stroke="#1E293B" strokeWidth={2.2} />
              <line x1={136} y1={424} x2={144} y2={424} stroke="#1E293B" strokeWidth={2.2} />
              {showLabels && (
                <text x={162} y={420} className="font-mono text-[10px] fill-slate-500">
                  GND (0V)
                </text>
              )}
            </g>

            {/* ==================== INSTRUMENT: XMM1 (PARALLEL VOLTMETER) ==================== */}
            <g
              className="cursor-pointer group"
              onClick={() => handleComponentClick('XMM1')}
            >
              <rect
                x={198}
                y={180}
                width={94}
                height={90}
                rx={6}
                strokeWidth={1.5}
                className={selectionClass('XMM1')}
              />
              {/* Instrument schematic block (classic grey Multisim XMM tile) */}
              <rect
                x={204}
                y={185}
                width={82}
                height={80}
                rx={4}
                fill="#E2E8F0"
                stroke="#475569"
                strokeWidth={1.8}
                className="group-hover:stroke-blue-600 transition-colors"
              />
              {/* Terminal pins + / - */}
              <circle cx={245} cy={185} r={3.5} fill="#DC2626" stroke="#1E293B" strokeWidth={1} />
              <circle cx={245} cy={265} r={3.5} fill="#1E293B" stroke="#1E293B" strokeWidth={1} />
              <text x={252} y={197} className="font-mono text-[10px] font-bold fill-slate-700">+</text>
              <text x={252} y={260} className="font-mono text-[10px] font-bold fill-slate-700">−</text>
              {/* Title */}
              <text x={245} y={202} textAnchor="middle" className="font-mono text-[11px] font-bold fill-slate-900">
                XMM1
              </text>
              {/* Mini black LCD screen on schematic tile */}
              <rect x={211} y={208} width={68} height={28} rx={2} fill="#090D0B" stroke="#334155" strokeWidth={1} />
              <text
                x={274}
                y={226}
                textAnchor="end"
                className={`font-mono text-[11px] font-semibold ${
                  xmm1Reading.isWarning ? 'fill-amber-400' : 'fill-emerald-300'
                }`}
              >
                {xmm1Reading.valueText} {xmm1Reading.unitText}
              </text>
              {/* Mode indicator */}
              <text x={245} y={248} textAnchor="middle" className="font-sans text-[9px] font-semibold fill-slate-600">
                {xmm1.mode === 'AC_VOLTAGE'
                  ? 'V ~ (AC)'
                  : xmm1.mode === 'AC_CURRENT'
                    ? 'A ~ (AC)'
                    : xmm1.mode === 'RESISTANCE'
                      ? 'Ω (OHM)'
                      : 'dB'}
              </text>
            </g>

            {/* ==================== INSTRUMENT: XMM2 (SERIES AMMETER) ==================== */}
            <g
              className="cursor-pointer group"
              onClick={() => handleComponentClick('XMM2')}
            >
              <rect
                x={310}
                y={58}
                width={100}
                height={84}
                rx={6}
                strokeWidth={1.5}
                className={selectionClass('XMM2')}
              />
              {/* Instrument schematic block */}
              <rect
                x={315}
                y={64}
                width={90}
                height={72}
                rx={4}
                fill="#E2E8F0"
                stroke="#475569"
                strokeWidth={1.8}
                className="group-hover:stroke-blue-600 transition-colors"
              />
              {/* Terminal pins + (left) and - (right) */}
              <circle cx={315} cy={100} r={3.5} fill="#DC2626" stroke="#1E293B" strokeWidth={1} />
              <circle cx={405} cy={100} r={3.5} fill="#1E293B" stroke="#1E293B" strokeWidth={1} />
              <text x={322} y={96} className="font-mono text-[10px] font-bold fill-slate-700">+</text>
              <text x={393} y={96} className="font-mono text-[10px] font-bold fill-slate-700">−</text>

              <text x={360} y={79} textAnchor="middle" className="font-mono text-[11px] font-bold fill-slate-900">
                XMM2
              </text>
              {/* Mini black LCD screen */}
              <rect x={322} y={85} width={76} height={28} rx={2} fill="#090D0B" stroke="#334155" strokeWidth={1} />
              <text
                x={393}
                y={103}
                textAnchor="end"
                className={`font-mono text-[11px] font-semibold ${
                  xmm2Reading.isWarning ? 'fill-amber-400' : 'fill-emerald-300'
                }`}
              >
                {xmm2Reading.valueText} {xmm2Reading.unitText}
              </text>
              <text x={360} y={126} textAnchor="middle" className="font-sans text-[9px] font-semibold fill-slate-600">
                {xmm2.mode === 'AC_CURRENT'
                  ? 'A ~ (AC)'
                  : xmm2.mode === 'AC_VOLTAGE'
                    ? 'V ~ (AC)'
                    : xmm2.mode === 'RESISTANCE'
                      ? 'Ω (OHM)'
                      : 'dB'}
              </text>
            </g>

            {/* ==================== COMPONENT: R1 (RESISTOR) ==================== */}
            <g
              className="cursor-pointer group"
              onClick={() => handleComponentClick('R1')}
            >
              <rect
                x={480}
                y={56}
                width={100}
                height={78}
                rx={6}
                strokeWidth={1.5}
                className={selectionClass('R1')}
              />
              {/* Leads + classic Multisim zigzag symbol */}
              <path
                d="M 485 100 L 502 100 L 507 89 L 516 111 L 525 89 L 534 111 L 543 89 L 552 111 L 557 100 L 575 100"
                fill="none"
                stroke="#7F1D1D"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="group-hover:stroke-blue-600 transition-colors"
              />
              {showLabels && (
                <g textAnchor="middle" className="font-mono">
                  <text x={530} y={76} className="text-[12px] font-bold fill-slate-900">
                    R1
                  </text>
                  <text x={530} y={128} className="text-[11px] font-semibold fill-slate-700">
                    {formattedR.value} {formattedR.unit}
                  </text>
                </g>
              )}
            </g>

            {/* ==================== COMPONENT: L1 (INDUCTOR) ==================== */}
            <g
              className="cursor-pointer group"
              onClick={() => handleComponentClick('L1')}
            >
              <rect
                x={630}
                y={188}
                width={118}
                height={114}
                rx={6}
                strokeWidth={1.5}
                className={selectionClass('L1')}
              />
              {/* Vertical leads + 4 classic inductor half-circle coils */}
              <path
                d="M 665 195 L 665 213 C 679 213, 679 229, 665 229 C 679 229, 679 245, 665 245 C 679 245, 679 261, 665 261 C 679 261, 679 277, 665 277 L 665 295"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="group-hover:stroke-blue-600 transition-colors"
              />
              {showLabels && (
                <g className="font-mono">
                  <text x={690} y={240} className="text-[12px] font-bold fill-slate-900">
                    L1
                  </text>
                  <text x={690} y={256} className="text-[11px] font-semibold fill-slate-700">
                    {formattedL.value} {formattedL.unit}
                  </text>
                </g>
              )}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
