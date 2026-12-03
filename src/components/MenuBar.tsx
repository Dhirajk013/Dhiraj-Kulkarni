import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Calculator,
  FilePlus2,
  Gamepad2,
  Grid3X3,
  HelpCircle,
  Play,
  RotateCcw,
  Square,
  Tag,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { RLSimulationResult } from '../types/circuit';

export type AppMode = 'sandbox' | 'challenge';

interface MenuBarProps {
  isRunning: boolean;
  simStatus: RLSimulationResult['status'];
  showGrid: boolean;
  showLabels: boolean;
  showWaveform: boolean;
  zoom: number;
  appMode: AppMode;
  score: number;
  completedCount: number;
  totalChallenges: number;
  onStartSimulation: () => void;
  onStopSimulation: () => void;
  onResetCircuit: () => void;
  onToggleGrid: () => void;
  onToggleLabels: () => void;
  onToggleWaveform: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onSelectComponent: (id: 'V1' | 'R1' | 'L1' | 'GND' | 'XMM1' | 'XMM2') => void;
  onSwitchMode: (mode: AppMode) => void;
  onOpenCalculator: () => void;
  onOpenHelp: () => void;
  onLoadPreset: (preset: 'default' | 'high_inductance' | 'resonance_test') => void;
}

type MenuKey = 'File' | 'Edit' | 'View' | 'Place' | 'Simulate' | 'Tools' | 'Help';

export const MenuBar: React.FC<MenuBarProps> = ({
  isRunning,
  simStatus,
  showGrid,
  showLabels,
  showWaveform,
  zoom,
  appMode,
  score,
  completedCount,
  totalChallenges,
  onStartSimulation,
  onStopSimulation,
  onResetCircuit,
  onToggleGrid,
  onToggleLabels,
  onToggleWaveform,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onSelectComponent,
  onSwitchMode,
  onOpenCalculator,
  onOpenHelp,
  onLoadPreset,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const menuItems: Record<
    MenuKey,
    Array<{ label: string; shortcut?: string; action: () => void; dividerAfter?: boolean }>
  > = {
    File: [
      { label: 'Load Default RL Circuit (220 V / 120 kΩ / 10 mH)', action: () => onLoadPreset('default') },
      { label: 'Load Inductive Phase-Lag Lab (220 V / 100 Ω / 300 mH)', action: () => onLoadPreset('high_inductance') },
      {
        label: 'Load High-Frequency Test (120 V / 500 Hz / 500 Ω / 200 mH)',
        action: () => onLoadPreset('resonance_test'),
        dividerAfter: true,
      },
      { label: 'Reset All Parameters', shortcut: 'Ctrl+R', action: onResetCircuit },
    ],
    Edit: [
      { label: 'Edit AC Source (V1)', action: () => onSelectComponent('V1') },
      { label: 'Edit Resistor (R1)', action: () => onSelectComponent('R1') },
      { label: 'Edit Inductor (L1)', action: () => onSelectComponent('L1'), dividerAfter: true },
      { label: 'Restore Default Values', action: onResetCircuit },
    ],
    View: [
      { label: showGrid ? 'Hide Dotted Grid' : 'Show Dotted Grid', action: onToggleGrid },
      { label: showLabels ? 'Hide Component Labels' : 'Show Component Labels', action: onToggleLabels },
      {
        label: showWaveform ? 'Hide AC Waveform & Phasor' : 'Show AC Waveform & Phasor',
        action: onToggleWaveform,
        dividerAfter: true,
      },
      { label: 'Zoom In', shortcut: '+', action: onZoomIn },
      { label: 'Zoom Out', shortcut: '-', action: onZoomOut },
      { label: 'Reset Zoom (100%)', action: onZoomReset },
    ],
    Place: [
      { label: 'Inspect AC Voltage Source (V1)', action: () => onSelectComponent('V1') },
      { label: 'Inspect Resistor (R1)', action: () => onSelectComponent('R1') },
      { label: 'Inspect Inductor (L1)', action: () => onSelectComponent('L1') },
      { label: 'Inspect Ground Reference (GND)', action: () => onSelectComponent('GND'), dividerAfter: true },
      { label: 'Focus Multimeter XMM1', action: () => onSelectComponent('XMM1') },
      { label: 'Focus Multimeter XMM2', action: () => onSelectComponent('XMM2') },
    ],
    Simulate: [
      { label: 'Start Simulation', shortcut: 'F5', action: onStartSimulation },
      { label: 'Stop Simulation', shortcut: 'Shift+F5', action: onStopSimulation, dividerAfter: true },
      {
        label: appMode === 'challenge' ? 'Switch to Sandbox Lab' : 'Enter Learning Challenges',
        action: () => onSwitchMode(appMode === 'challenge' ? 'sandbox' : 'challenge'),
      },
    ],
    Tools: [
      { label: 'RL Impedance Calculator', action: onOpenCalculator },
      { label: 'Oscilloscope & Phasor Plot', action: onToggleWaveform },
    ],
    Help: [
      { label: 'Circuit Lab Guide & Formulas', shortcut: 'F1', action: onOpenHelp },
    ],
  };

  return (
    <header className="bg-slate-100 border-b border-slate-300 select-none z-30">
      {/* Classic Top Menu Strip (3-zone clean contract) */}
      <div
        ref={menuContainerRef}
        className="flex items-center justify-between gap-8 px-4 h-10 bg-slate-200/80 border-b border-slate-300"
      >
        {/* Zone 1: Single-line Brand Title */}
        <div className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          RL Circuit Simulator
        </div>

        {/* Zone 2: Multisim Menu Bar Options */}
        <nav aria-label="Workspace menu" className="hidden md:flex items-center gap-1">
          {(Object.keys(menuItems) as MenuKey[]).map((menuKey) => {
            const isOpen = openMenu === menuKey;
            return (
              <div key={menuKey} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : menuKey)}
                  onMouseEnter={() => {
                    if (openMenu !== null) setOpenMenu(menuKey);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    isOpen
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 hover:bg-slate-300/70 hover:text-slate-900'
                  }`}
                >
                  {menuKey}
                </button>
                {isOpen && (
                  <div className="absolute left-0 top-full mt-1 w-72 bg-white border border-slate-300 rounded-md shadow-lg py-1 z-50">
                    {menuItems[menuKey].map((item, idx) => (
                      <React.Fragment key={idx}>
                        <button
                          type="button"
                          onClick={() => {
                            item.action();
                            setOpenMenu(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between gap-4"
                        >
                          <span className="truncate">{item.label}</span>
                          {item.shortcut && (
                            <span className="text-[11px] font-mono text-slate-400 shrink-0">
                              {item.shortcut}
                            </span>
                          )}
                        </button>
                        {item.dividerAfter && <div className="my-1 border-t border-slate-200" />}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Primary Mode Action */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
            <span>Score: {score} pts</span>
            <span aria-hidden="true">·</span>
            <span>
              {completedCount}/{totalChallenges} Solved
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSwitchMode(appMode === 'sandbox' ? 'challenge' : 'sandbox')}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              appMode === 'challenge'
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>{appMode === 'challenge' ? 'Challenge Mode' : 'Play Challenges'}</span>
          </button>
        </div>
      </div>

      {/* Multisim Instrument & Simulation Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-slate-100">
        {/* Left: Simulation Run / Stop + Status */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onStartSimulation}
            disabled={isRunning}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isRunning
                ? 'bg-emerald-600 text-white border-emerald-700 opacity-90 cursor-default'
                : 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700 shadow-xs'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Simulation</span>
          </button>

          <button
            type="button"
            onClick={onStopSimulation}
            disabled={!isRunning}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              !isRunning
                ? 'bg-slate-200 text-slate-400 border-slate-300 cursor-default'
                : 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700 shadow-xs'
            }`}
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Stop Simulation</span>
          </button>

          <div className="h-5 w-px bg-slate-300 mx-1 hidden sm:block" />

          {/* Explicit text + symbol operating status (non-hue-only) */}
          <div className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap">
            {simStatus === 'running' && (
              <span className="text-emerald-700 font-semibold">● Running · AC Steady-State</span>
            )}
            {simStatus === 'stopped' && (
              <span className="text-slate-600">■ Stopped · Circuit Idle</span>
            )}
            {simStatus === 'overload' && (
              <span className="text-amber-700 font-semibold">▲ Overload · High Loop Current</span>
            )}
          </div>
        </div>

        {/* Right: CAD Workspace View & Tool Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onLoadPreset('default')}
            title="Load Default 220V / 120kΩ / 10mH Circuit"
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden lg:inline">Default RL</span>
          </button>

          <button
            type="button"
            onClick={onResetCircuit}
            title="Reset circuit parameters"
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden lg:inline">Reset</span>
          </button>

          <div className="h-5 w-px bg-slate-300 mx-0.5" />

          <button
            type="button"
            onClick={onToggleGrid}
            aria-pressed={showGrid}
            title="Toggle Dotted Grid"
            className={`px-2.5 py-1.5 text-xs font-medium border rounded flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              showGrid
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Grid</span>
          </button>

          <button
            type="button"
            onClick={onToggleLabels}
            aria-pressed={showLabels}
            title="Toggle Component Labels"
            className={`px-2.5 py-1.5 text-xs font-medium border rounded flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              showLabels
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Labels</span>
          </button>

          <button
            type="button"
            onClick={onToggleWaveform}
            aria-pressed={showWaveform}
            title="Toggle Live AC Waveform & Phasor View"
            className={`px-2.5 py-1.5 text-xs font-medium border rounded flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              showWaveform
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Waveform</span>
          </button>

          <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden">
            <button
              type="button"
              onClick={onZoomOut}
              title="Zoom Out"
              className="p-1.5 text-slate-700 hover:bg-slate-100 border-r border-slate-200"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomReset}
              title="Reset Zoom"
              className="px-2 py-1 text-xs font-mono tabular-nums text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              title="Zoom In"
              className="p-1.5 text-slate-700 hover:bg-slate-100 border-l border-slate-200"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCalculator}
            title="RL Impedance Calculator"
            className="p-1.5 text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
          >
            <Calculator className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            title="Lab Reference & Help"
            className="p-1.5 text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
