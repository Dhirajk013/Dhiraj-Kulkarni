export type ComponentId = 'V1' | 'R1' | 'L1' | 'GND' | 'XMM1' | 'XMM2';

export type MeterMode = 'AC_VOLTAGE' | 'AC_CURRENT' | 'RESISTANCE' | 'DECIBEL';

export type ProbeTarget = 'SOURCE' | 'RESISTOR' | 'INDUCTOR';

export interface CircuitParams {
  voltageVrms: number;     // V1 RMS Voltage (default 220 V)
  frequencyHz: number;     // V1 Frequency (default 50 Hz)
  phaseDeg: number;        // V1 Phase (default 0 deg)
  resistanceOhms: number;  // R1 Resistance (default 120000 Ohm = 120 kOhm)
  inductanceHenry: number; // L1 Inductance (default 0.01 H = 10 mH)
}

export interface RLSimulationResult {
  inductiveReactanceOhms: number; // X_L = 2 * pi * f * L
  impedanceOhms: number;          // |Z| = sqrt(R^2 + X_L^2)
  currentAmps: number;            // I = V / |Z|
  currentMilliAmps: number;       // I in mA
  phaseLagDeg: number;            // phi = atan(X_L / R) in degrees
  powerFactor: number;            // cos(phi)
  resistorVoltageVrms: number;    // V_R = I * R
  inductorVoltageVrms: number;    // V_L = I * X_L
  realPowerWatts: number;         // P = I^2 * R
  reactivePowerVar: number;       // Q = I^2 * X_L
  apparentPowerVA: number;        // S = V * I
  status: 'stopped' | 'running' | 'overload';
}

export interface MultimeterConfig {
  id: 'XMM1' | 'XMM2';
  name: string;
  connectionType: 'parallel' | 'series';
  mode: MeterMode;
  probeTarget: ProbeTarget;
}

export interface WireConnectionState {
  v1ToXmm2: boolean;
  xmm2ToR1: boolean;
  r1ToL1: boolean;
  l1ToGnd: boolean;
  v1ToGnd: boolean;
  xmm1Parallel: boolean;
}

export type ChallengeId =
  | 'identify_components'
  | 'connect_circuit'
  | 'select_instruments'
  | 'calculate_current'
  | 'tune_circuit';

export interface ChallengeDefinition {
  id: ChallengeId;
  order: number;
  title: string;
  objective: string;
  points: number;
  hint: string;
}
