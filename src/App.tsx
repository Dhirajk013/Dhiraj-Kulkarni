import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HelpAndToolsModal } from './components/HelpAndToolsModal';
import { AppMode, MenuBar } from './components/MenuBar';
import { MultimeterPanel } from './components/MultimeterPanel';
import { PropertiesAndLabPanel } from './components/PropertiesAndLabPanel';
import { SchematicCanvas } from './components/SchematicCanvas';
import { WaveformAndPhasor } from './components/WaveformAndPhasor';
import { CHALLENGES } from './data/challenges';
import {
  ChallengeId,
  CircuitParams,
  ComponentId,
  MeterMode,
  MultimeterConfig,
  ProbeTarget,
  WireConnectionState,
} from './types/circuit';
import { DEFAULT_CIRCUIT_PARAMS, solveRLCircuit } from './utils/rlPhysics';

const ALL_WIRES_CONNECTED: WireConnectionState = {
  v1ToXmm2: true,
  xmm2ToR1: true,
  r1ToL1: true,
  l1ToGnd: true,
  v1ToGnd: true,
  xmm1Parallel: true,
};

const ALL_WIRES_DISCONNECTED: WireConnectionState = {
  v1ToXmm2: false,
  xmm2ToR1: false,
  r1ToL1: false,
  l1ToGnd: false,
  v1ToGnd: false,
  xmm1Parallel: false,
};

export default function App() {
  const [params, setParams] = useState<CircuitParams>(DEFAULT_CIRCUIT_PARAMS);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showWaveform, setShowWaveform] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [selectedComponent, setSelectedComponent] = useState<ComponentId | null>('V1');

  const [xmm1, setXmm1] = useState<MultimeterConfig>({
    id: 'XMM1',
    name: 'Multimeter XMM1',
    connectionType: 'parallel',
    mode: 'AC_VOLTAGE',
    probeTarget: 'SOURCE',
  });

  const [xmm2, setXmm2] = useState<MultimeterConfig>({
    id: 'XMM2',
    name: 'Multimeter XMM2',
    connectionType: 'series',
    mode: 'AC_CURRENT',
    probeTarget: 'SOURCE',
  });

  const [wires, setWires] = useState<WireConnectionState>(ALL_WIRES_CONNECTED);

  // Game & Challenge State
  const [appMode, setAppMode] = useState<AppMode>('sandbox');
  const [activeChallengeId, setActiveChallengeId] =
    useState<ChallengeId>('identify_components');
  const [completedChallenges, setCompletedChallenges] = useState<ChallengeId[]>([]);
  const [score, setScore] = useState<number>(0);
  const [identifyStep, setIdentifyStep] = useState<'find_resistor' | 'find_inductor' | 'done'>(
    'find_resistor'
  );
  const [challengeFeedback, setChallengeFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const [activeModal, setActiveModal] = useState<'calculator' | 'help' | null>(null);

  const isCircuitComplete =
    wires.v1ToXmm2 && wires.xmm2ToR1 && wires.r1ToL1 && wires.l1ToGnd && wires.v1ToGnd;

  const sim = useMemo(
    () => solveRLCircuit(params, isRunning, isCircuitComplete),
    [params, isRunning, isCircuitComplete]
  );

  const awardChallenge = useCallback(
    (id: ChallengeId, successMessage: string) => {
      const challenge = CHALLENGES.find((c) => c.id === id);
      if (!challenge) return;
      setCompletedChallenges((prev) => {
        if (prev.includes(id)) return prev;
        setScore((s) => s + challenge.points);
        return [...prev, id];
      });
      setChallengeFeedback({ type: 'success', message: successMessage });
    },
    []
  );

  // Keyboard shortcuts for Multisim-style F5 / Shift+F5 simulation toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5' && !e.shiftKey) {
        e.preventDefault();
        setIsRunning(true);
      } else if (e.key === 'F5' && e.shiftKey) {
        e.preventDefault();
        setIsRunning(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleUpdateParams = (patch: Partial<CircuitParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleResetCircuit = () => {
    setParams(DEFAULT_CIRCUIT_PARAMS);
    setWires(ALL_WIRES_CONNECTED);
    setXmm1((prev) => ({ ...prev, mode: 'AC_VOLTAGE', probeTarget: 'SOURCE' }));
    setXmm2((prev) => ({ ...prev, mode: 'AC_CURRENT' }));
    setIsRunning(true);
  };

  const handleLoadPreset = (preset: 'default' | 'high_inductance' | 'resonance_test') => {
    setWires(ALL_WIRES_CONNECTED);
    if (preset === 'default') {
      setParams(DEFAULT_CIRCUIT_PARAMS);
    } else if (preset === 'high_inductance') {
      setParams({
        voltageVrms: 220,
        frequencyHz: 50,
        phaseDeg: 0,
        resistanceOhms: 100,
        inductanceHenry: 0.3, // 300 mH -> X_L ≈ 94.25 Ω, clear phase lag ~43.3°
      });
    } else {
      setParams({
        voltageVrms: 120,
        frequencyHz: 500,
        phaseDeg: 0,
        resistanceOhms: 500,
        inductanceHenry: 0.2, // 200 mH -> X_L ≈ 628.3 Ω
      });
    }
    setIsRunning(true);
  };

  const handleMeterModeChange = (meterId: 'XMM1' | 'XMM2', mode: MeterMode) => {
    if (meterId === 'XMM1') {
      setXmm1((prev) => ({ ...prev, mode }));
    } else {
      setXmm2((prev) => ({ ...prev, mode }));
    }
    setSelectedComponent(meterId);
  };

  const handleProbeChange = (meterId: 'XMM1' | 'XMM2', target: ProbeTarget) => {
    if (meterId === 'XMM1') {
      setXmm1((prev) => ({ ...prev, probeTarget: target }));
    }
  };

  const handleSwitchMode = (mode: AppMode) => {
    setAppMode(mode);
    setChallengeFeedback(null);
    if (mode === 'sandbox') {
      setWires(ALL_WIRES_CONNECTED);
    } else {
      // Prepare active challenge environment
      handleSelectChallenge(activeChallengeId);
    }
  };

  const handleSelectChallenge = (id: ChallengeId) => {
    setActiveChallengeId(id);
    setChallengeFeedback(null);

    if (id === 'identify_components') {
      setWires(ALL_WIRES_CONNECTED);
      setIdentifyStep(completedChallenges.includes(id) ? 'done' : 'find_resistor');
    } else if (id === 'connect_circuit') {
      if (!completedChallenges.includes(id)) {
        setWires(ALL_WIRES_DISCONNECTED);
        setIsRunning(false);
      } else {
        setWires(ALL_WIRES_CONNECTED);
      }
    } else if (id === 'select_instruments') {
      setWires(ALL_WIRES_CONNECTED);
      if (!completedChallenges.includes(id)) {
        setXmm1((prev) => ({ ...prev, mode: 'RESISTANCE', probeTarget: 'SOURCE' }));
        setXmm2((prev) => ({ ...prev, mode: 'DECIBEL' }));
        setIsRunning(false);
      }
    } else if (id === 'calculate_current') {
      setWires(ALL_WIRES_CONNECTED);
      setParams(DEFAULT_CIRCUIT_PARAMS);
      setXmm1((prev) => ({ ...prev, mode: 'AC_VOLTAGE', probeTarget: 'SOURCE' }));
      setXmm2((prev) => ({ ...prev, mode: 'AC_CURRENT' }));
    } else if (id === 'tune_circuit') {
      setWires(ALL_WIRES_CONNECTED);
      setParams(DEFAULT_CIRCUIT_PARAMS);
      setXmm1((prev) => ({ ...prev, mode: 'AC_VOLTAGE', probeTarget: 'SOURCE' }));
      setXmm2((prev) => ({ ...prev, mode: 'AC_CURRENT' }));
      setIsRunning(true);
    }
  };

  const handleSchematicIdentifyClick = (id: ComponentId) => {
    setSelectedComponent(id);
    if (activeChallengeId !== 'identify_components') return;

    if (identifyStep === 'find_resistor') {
      if (id === 'R1') {
        setIdentifyStep('find_inductor');
        setChallengeFeedback({
          type: 'info',
          message: 'Correct! That zigzag symbol is Resistor R1 (120 kΩ). Now click the Inductor (L1).',
        });
      } else {
        setChallengeFeedback({
          type: 'error',
          message: `You clicked ${id}. Look for the zigzag resistor symbol labeled in kΩ.`,
        });
      }
    } else if (identifyStep === 'find_inductor') {
      if (id === 'L1') {
        setIdentifyStep('done');
        awardChallenge(
          'identify_components',
          'Excellent! Both Resistor (R1) and Inductor (L1) identified (+100 pts).'
        );
      } else {
        setChallengeFeedback({
          type: 'error',
          message: `You clicked ${id}. Look for the coiled inductor symbol labeled in mH.`,
        });
      }
    }
  };

  const handleToggleWire = (wireKey: keyof WireConnectionState) => {
    setWires((prev) => {
      const next = { ...prev, [wireKey]: !prev[wireKey] };
      const allDone = Object.values(next).every(Boolean);
      if (allDone && activeChallengeId === 'connect_circuit') {
        setIsRunning(true);
        awardChallenge(
          'connect_circuit',
          'Circuit loop and parallel voltmeter complete! Simulation energized (+150 pts).'
        );
      }
      return next;
    });
  };

  const handleAutoWireAll = () => {
    setWires(ALL_WIRES_CONNECTED);
    setIsRunning(true);
    if (activeChallengeId === 'connect_circuit') {
      awardChallenge(
        'connect_circuit',
        'All 6 series RL & voltmeter traces connected and energized (+150 pts).'
      );
    }
  };

  const handleVerifyInstruments = () => {
    if (xmm1.mode !== 'AC_VOLTAGE') {
      setChallengeFeedback({
        type: 'error',
        message: 'Set XMM1 (parallel meter) to AC Voltage (V~) to measure the 220 V source.',
      });
      return;
    }
    if (xmm2.mode !== 'AC_CURRENT') {
      setChallengeFeedback({
        type: 'error',
        message: 'Set XMM2 (series meter) to AC Current (A~) to measure loop current.',
      });
      return;
    }
    if (!isRunning) {
      setIsRunning(true);
    }
    awardChallenge(
      'select_instruments',
      'Instruments properly configured! XMM1 reads 220 V and XMM2 reads 1.833 mA (+150 pts).'
    );
  };

  const handleVerifyCalculation = (enteredMilliAmps: string) => {
    const parsed = parseFloat(enteredMilliAmps);
    if (Number.isNaN(parsed)) {
      setChallengeFeedback({
        type: 'error',
        message: 'Enter a valid numeric value in mA (for example, 1.833).',
      });
      return;
    }
    setIsRunning(true);
    const expected = sim.currentMilliAmps; // ~1.83333 mA
    if (Math.abs(parsed - expected) <= 0.05) {
      awardChallenge(
        'calculate_current',
        `Spot on! I = 220 V / 120 kΩ ≈ ${expected.toFixed(3)} mA, matching XMM2 (+200 pts).`
      );
    } else {
      setChallengeFeedback({
        type: 'error',
        message: `Your answer (${parsed} mA) differs from V / √(R² + X_L²). Remember 220 V / 120,000 Ω is in Amps—multiply by 1000 for mA.`,
      });
    }
  };

  const handleVerifyTuneTarget = () => {
    if (!isRunning) {
      setChallengeFeedback({
        type: 'error',
        message: 'Start the simulation first so live current flows through XMM2.',
      });
      return;
    }
    if (sim.currentMilliAmps >= 9.5 && sim.currentMilliAmps <= 10.5) {
      awardChallenge(
        'tune_circuit',
        `Target achieved! Loop current is ${sim.currentMilliAmps.toFixed(3)} mA (+250 pts).`
      );
    } else {
      setChallengeFeedback({
        type: 'error',
        message: `Current is ${sim.currentMilliAmps.toFixed(3)} mA. Adjust R1 closer to 22 kΩ until XMM2 reads between 9.500 and 10.500 mA.`,
      });
    }
  };

  const isWireEditMode =
    appMode === 'challenge' && activeChallengeId === 'connect_circuit';
  const isIdentifyMode =
    appMode === 'challenge' && activeChallengeId === 'identify_components';

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      <MenuBar
        isRunning={isRunning}
        simStatus={sim.status}
        showGrid={showGrid}
        showLabels={showLabels}
        showWaveform={showWaveform}
        zoom={zoom}
        appMode={appMode}
        score={score}
        completedCount={completedChallenges.length}
        totalChallenges={CHALLENGES.length}
        onStartSimulation={() => setIsRunning(true)}
        onStopSimulation={() => setIsRunning(false)}
        onResetCircuit={handleResetCircuit}
        onToggleGrid={() => setShowGrid((g) => !g)}
        onToggleLabels={() => setShowLabels((l) => !l)}
        onToggleWaveform={() => setShowWaveform((w) => !w)}
        onZoomIn={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
        onZoomOut={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
        onZoomReset={() => setZoom(1)}
        onSelectComponent={(id) => {
          setSelectedComponent(id);
          if (id === 'V1' || id === 'R1' || id === 'L1') {
            setAppMode('sandbox');
          }
        }}
        onSwitchMode={handleSwitchMode}
        onOpenCalculator={() => setActiveModal('calculator')}
        onOpenHelp={() => setActiveModal('help')}
        onLoadPreset={handleLoadPreset}
      />

      {/* Main Multisim Workspace Grid */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Center Stage: Schematic + Digital Multimeters + Oscilloscope */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <SchematicCanvas
            params={params}
            sim={sim}
            isRunning={isRunning}
            showGrid={showGrid}
            showLabels={showLabels}
            zoom={zoom}
            selectedComponent={selectedComponent}
            xmm1={xmm1}
            xmm2={xmm2}
            wires={wires}
            wireEditMode={isWireEditMode}
            identifyMode={isIdentifyMode}
            identifyStep={identifyStep}
            onSelectComponent={(id) => setSelectedComponent(id)}
            onToggleWire={handleToggleWire}
            onSchematicIdentifyClick={handleSchematicIdentifyClick}
          />

          {/* Interactive Digital Multimeters XMM1 & XMM2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MultimeterPanel
              meter={xmm1}
              params={params}
              sim={sim}
              isRunning={isRunning}
              isCircuitComplete={isCircuitComplete}
              isFocused={selectedComponent === 'XMM1'}
              onModeChange={handleMeterModeChange}
              onProbeChange={handleProbeChange}
              onFocus={(id) => setSelectedComponent(id)}
            />
            <MultimeterPanel
              meter={xmm2}
              params={params}
              sim={sim}
              isRunning={isRunning}
              isCircuitComplete={isCircuitComplete}
              isFocused={selectedComponent === 'XMM2'}
              onModeChange={handleMeterModeChange}
              onProbeChange={handleProbeChange}
              onFocus={(id) => setSelectedComponent(id)}
            />
          </div>

          {showWaveform && (
            <WaveformAndPhasor params={params} sim={sim} isRunning={isRunning} />
          )}
        </div>

        {/* Right Control & Learning Deck */}
        <div className="lg:col-span-4 lg:sticky lg:top-4">
          <PropertiesAndLabPanel
            appMode={appMode}
            params={params}
            sim={sim}
            isRunning={isRunning}
            selectedComponent={selectedComponent}
            xmm1={xmm1}
            xmm2={xmm2}
            wires={wires}
            activeChallengeId={activeChallengeId}
            completedChallenges={completedChallenges}
            score={score}
            identifyStep={identifyStep}
            challengeFeedback={challengeFeedback}
            onSwitchMode={handleSwitchMode}
            onUpdateParams={handleUpdateParams}
            onResetCircuit={handleResetCircuit}
            onSelectChallenge={handleSelectChallenge}
            onResetWiresForChallenge={() => {
              setWires(ALL_WIRES_DISCONNECTED);
              setIsRunning(false);
              setChallengeFeedback(null);
            }}
            onAutoWireAll={handleAutoWireAll}
            onVerifyInstruments={handleVerifyInstruments}
            onVerifyCalculation={handleVerifyCalculation}
            onVerifyTuneTarget={handleVerifyTuneTarget}
            onStartSimulation={() => setIsRunning(true)}
          />
        </div>
      </main>

      <HelpAndToolsModal
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        onApplyToCircuit={(v, f, rOhms, lHenry) => {
          setParams((prev) => ({
            ...prev,
            voltageVrms: v,
            frequencyHz: f,
            resistanceOhms: rOhms,
            inductanceHenry: lHenry,
          }));
          setWires(ALL_WIRES_CONNECTED);
          setIsRunning(true);
        }}
      />
    </div>
  );
}
