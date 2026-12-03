import React from 'react';
import { Flag, LogIn } from 'lucide-react';
import { Coord, GameMode, MazeCell, StackFrame } from '../types/maze';
import { canMoveBetween, coordKey } from '../utils/mazeEngine';
import { SpiderSprite } from './SpiderSprite';

interface MazeBoardProps {
  grid: MazeCell[][];
  stack: StackFrame[];
  visitedKeys: Set<string>;
  backtrackedKeys: Set<string>;
  spiderPos: Coord;
  facingDeg: number;
  isDeadEnd: boolean;
  isVictorious: boolean;
  wallBump: boolean;
  gameMode: GameMode;
  onCellClick: (coord: Coord) => void;
}

export const MazeBoard: React.FC<MazeBoardProps> = ({
  grid,
  stack,
  visitedKeys,
  backtrackedKeys,
  spiderPos,
  facingDeg,
  isDeadEnd,
  isVictorious,
  wallBump,
  gameMode,
  onCellClick,
}) => {
  const size = grid.length;
  const stackKeySet = new Set(stack.map((f) => coordKey(f.row, f.col)));
  const prevStackFrame = stack.length >= 2 ? stack[stack.length - 2] : null;

  // Build SVG silk thread polyline connecting stack frames from A to current spider position
  const silkPoints = stack
    .map((f) => {
      const cx = ((f.col + 0.5) / size) * 100;
      const cy = ((f.row + 0.5) / size) * 100;
      return `${cx},${cy}`;
    })
    .join(' ');

  return (
    <div className="bg-[#FEF3C7] border-[6px] border-[#451A03] rounded-xl p-3 sm:p-4 shadow-xl">
      {/* Board Header Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#D97706]/30 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#451A03]">
          <span className="inline-flex items-center gap-1">
            <LogIn className="w-3.5 h-3.5 text-blue-700" />
            <span>A: Spider Entrance</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Flag className="w-3.5 h-3.5 text-emerald-700" />
            <span>B: Freedom Exit</span>
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[#78350F]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-sky-200 border border-sky-500 inline-block" />
            Active Stack
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-rose-200 border border-rose-400 inline-block" />
            Backtracked
          </span>
        </div>
      </div>

      {/* Square Maze Container */}
      <div
        className={`relative w-full aspect-square max-w-[560px] mx-auto bg-[#451A03] p-[4px] rounded-md shadow-inner ${
          wallBump ? 'animate-bump' : ''
        }`}
      >
        <div
          className="relative w-full h-full grid"
          style={{
            gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
          }}
        >
          {grid.map((rowArr) =>
            rowArr.map((cell) => {
              const key = coordKey(cell.row, cell.col);
              const isStart = cell.row === 0 && cell.col === 0;
              const isExit = cell.row === size - 1 && cell.col === size - 1;
              const inStack = stackKeySet.has(key);
              const isBacktracked = backtrackedKeys.has(key);
              const isVisited = visitedKeys.has(key);
              const isCurrent =
                spiderPos.row === cell.row && spiderPos.col === cell.col;

              const isValidForwardMove =
                gameMode === 'MANUAL' &&
                !isVictorious &&
                canMoveBetween(grid, spiderPos, cell) &&
                !isVisited;

              const isBacktrackTarget =
                gameMode === 'MANUAL' &&
                !isVictorious &&
                prevStackFrame !== null &&
                prevStackFrame.row === cell.row &&
                prevStackFrame.col === cell.col;

              const isClickable = isValidForwardMove || isBacktrackTarget;

              // Colorful board palette with clear DFS state signaling
              let bgClass =
                (cell.row + cell.col) % 2 === 0
                  ? 'bg-[#FFFBEB]'
                  : 'bg-[#FEF3C7]';

              if (isBacktracked) {
                bgClass = 'bg-rose-100';
              } else if (inStack) {
                bgClass = 'bg-sky-100';
              }

              if (isStart) {
                bgClass = inStack ? 'bg-blue-100' : 'bg-blue-50';
              }
              if (isExit) {
                bgClass = isVictorious ? 'bg-emerald-200' : 'bg-emerald-100';
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onCellClick({ row: cell.row, col: cell.col })}
                  aria-label={`Cell ${cell.row}, ${cell.col}${isStart ? ' Entrance A' : ''}${isExit ? ' Exit B' : ''}`}
                  style={{
                    borderTop: cell.walls.top
                      ? '4px solid #451A03'
                      : '1px solid rgba(180, 83, 9, 0.14)',
                    borderRight: cell.walls.right
                      ? '4px solid #451A03'
                      : '1px solid rgba(180, 83, 9, 0.14)',
                    borderBottom: cell.walls.bottom
                      ? '4px solid #451A03'
                      : '1px solid rgba(180, 83, 9, 0.14)',
                    borderLeft: cell.walls.left
                      ? '4px solid #451A03'
                      : '1px solid rgba(180, 83, 9, 0.14)',
                  }}
                  className={`relative flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${bgClass} ${
                    isClickable
                      ? 'cursor-pointer hover:brightness-95'
                      : 'cursor-default'
                  }`}
                >
                  {/* Coordinate label in subtle corner */}
                  <span className="absolute top-0.5 left-1 font-mono text-[9px] sm:text-[10px] text-[#78350F]/55 select-none pointer-events-none">
                    {cell.row},{cell.col}
                  </span>

                  {/* Start A Marker */}
                  {isStart && (
                    <span className="font-display font-extrabold text-sm sm:text-base text-blue-800 select-none pointer-events-none">
                      A
                    </span>
                  )}

                  {/* Exit B Marker */}
                  {isExit && !isCurrent && (
                    <span className="font-display font-extrabold text-base sm:text-lg text-emerald-800 select-none pointer-events-none">
                      B
                    </span>
                  )}

                  {/* Dead-end Backtracked indicator */}
                  {isBacktracked && !isCurrent && (
                    <span
                      aria-hidden="true"
                      className="text-xs font-mono font-bold text-rose-500/80 select-none pointer-events-none"
                    >
                      ×
                    </span>
                  )}

                  {/* Valid Manual Next-Step Cue */}
                  {isValidForwardMove && !isExit && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-amber-500/60 ring-2 ring-amber-600/40 pointer-events-none"
                    />
                  )}
                  {isBacktrackTarget && isDeadEnd && (
                    <span
                      aria-hidden="true"
                      className="text-[10px] font-mono font-bold text-rose-700 pointer-events-none"
                    >
                      POP
                    </span>
                  )}
                </button>
              );
            })
          )}

          {/* Spider Silk Path SVG Overlay (Stack Trail) */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          >
            {stack.length > 1 && (
              <polyline
                points={silkPoints}
                fill="none"
                stroke={isVictorious ? '#059669' : '#0284C7'}
                strokeWidth="1.2"
                strokeDasharray="2.2 1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.75"
              />
            )}
          </svg>

          {/* Smoothly Positioned Animated Spider Overlay */}
          <div
            className="absolute z-20 pointer-events-none"
            style={{
              width: `${100 / size}%`,
              height: `${100 / size}%`,
              top: 0,
              left: 0,
              transform: `translate(${spiderPos.col * 100}%, ${spiderPos.row * 100}%)`,
              transition: 'transform 170ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <SpiderSprite
              facingDeg={facingDeg}
              isVictorious={isVictorious}
              isDeadEnd={isDeadEnd}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
