import { ChallengeDefinition } from '../types/circuit';

export const CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'identify_components',
    order: 1,
    title: 'Identify Circuit Components',
    objective:
      'Click the Resistor (R1) and then the Inductor (L1) directly on the schematic workspace to verify component symbols.',
    points: 100,
    hint: 'A resistor uses a zigzag symbol labeled with Ohms (kΩ), while an inductor uses coiled loops labeled in Henrys (mH).',
  },
  {
    id: 'connect_circuit',
    order: 2,
    title: 'Connect the Series RL Circuit',
    objective:
      'Complete all 6 schematic red-wire connections: wire V1, XMM2, R1, L1, and GND in series, and connect XMM1 in parallel across the source.',
    points: 150,
    hint: 'Click each dashed wire path on the schematic to lay the red copper trace. Remember: ammeters (XMM2) go in series, voltmeters (XMM1) go in parallel.',
  },
  {
    id: 'select_instruments',
    order: 3,
    title: 'Select Measuring Instruments',
    objective:
      'Configure XMM1 to measure AC Voltage (220 V) and XMM2 to measure AC Current (1.833 mA), then start the simulation.',
    points: 150,
    hint: 'Use the mode buttons on XMM1 (AC Voltage) and XMM2 (AC Current), then click Start Simulation in the toolbar.',
  },
  {
    id: 'calculate_current',
    order: 4,
    title: 'Calculate RL Circuit Current',
    objective:
      'With V1 = 220 V (50 Hz), R1 = 120 kΩ, and L1 = 10 mH, calculate the total circuit current in mA (to 3 decimal places) and verify.',
    points: 200,
    hint: 'First compute X_L = 2πfL ≈ 3.14 Ω. Since R = 120,000 Ω, Z = √(R² + X_L²) ≈ 120,000 Ω, so I = V / Z = 220 / 120,000 A.',
  },
  {
    id: 'tune_circuit',
    order: 5,
    title: 'Tune Load for Target Current',
    objective:
      'Adjust R1, L1, or Frequency while running the simulation until loop current XMM2 reaches 10.0 mA ± 0.5 mA (between 9.5 mA and 10.5 mA).',
    points: 250,
    hint: 'Using Ohm’s law I = V / Z: at 220 V, for I ≈ 10 mA (0.01 A), you need total impedance Z ≈ 22 kΩ.',
  },
];
