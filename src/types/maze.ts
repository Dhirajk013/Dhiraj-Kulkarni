export interface Walls {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export interface MazeCell {
  row: number;
  col: number;
  walls: Walls;
}

export interface Coord {
  row: number;
  col: number;
}

export interface StackFrame {
  id: string;
  row: number;
  col: number;
  stepNumber: number;
  label: string;
}

export type TraceType = 'START' | 'PUSH' | 'POP' | 'DEAD_END' | 'VICTORY' | 'WALL';

export interface TraceEntry {
  id: string;
  type: TraceType;
  message: string;
}

export type GameMode = 'MANUAL' | 'AUTO_DFS';
export type GameStatus = 'READY' | 'RUNNING' | 'PAUSED' | 'VICTORY';
export type SpeedSetting = 'SLOW' | 'NORMAL' | 'FAST';
