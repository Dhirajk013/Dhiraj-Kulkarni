import React from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Layers } from 'lucide-react';
import { StackFrame, TraceEntry } from '../types/maze';

interface StackPanelProps {
  stack: StackFrame[];
  pushCount: number;
  popCount: number;
  isDeadEnd: boolean;
  isVictorious: boolean;
  traceLog: TraceEntry[];
  onPopBacktrack: () => void;
}

export const StackPanel: React.FC<StackPanelProps> = ({
  stack,
  pushCount,
  popCount,
  isDeadEnd,
  isVictorious,
  traceLog,
  onPopBacktrack,
}) => {
  // Display LIFO stack from Top (newest) down to Bottom (Entrance A)
  const displayFrames = [...stack].reverse();

  return (
    <aside className="bg-white border-[4px] border-[#451A03] rounded-xl overflow-hidden shadow-xl flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 bg-[#78350F] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-amber-300" />
          <h2 className="font-display font-bold text-base tracking-tight">
            DFS Call Stack (LIFO)
          </h2>
        </div>
        <span className="font-mono text-xs tabular-nums text-amber-200">
          Size: {stack.length}
        </span>
      </div>

      {/* Stack Operation Counters */}
      <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between text-xs font-mono tabular-nums text-slate-700">
        <span className="inline-flex items-center gap-1">
          <ArrowDownToLine className="w-3.5 h-3.5 text-blue-700" />
          <span>Pushes: {pushCount}</span>
        </span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1">
          <ArrowUpFromLine className="w-3.5 h-3.5 text-rose-700" />
          <span>Pops (Backtracks): {popCount}</span>
        </span>
      </div>

      {/* Dead-End Warning & Quick Pop Control */}
      {isDeadEnd && !isVictorious && (
        <div className="mx-3 mt-3 p-2.5 bg-rose-50 border border-rose-300 rounded-lg flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-rose-800">
            Dead End! Pop top cell to backtrack.
          </span>
          <button
            type="button"
            onClick={onPopBacktrack}
            disabled={stack.length <= 1}
            className="px-3 py-1.5 text-xs font-bold bg-rose-600 text-white rounded-md hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            POP Stack
          </button>
        </div>
      )}

      {/* Visual LIFO Stack Container */}
      <div className="p-3 flex-1 flex flex-col gap-3">
        <div className="border-2 border-t-0 border-slate-300 rounded-b-lg bg-slate-50 p-2.5 min-h-[250px] max-h-[300px] overflow-y-auto flex flex-col gap-1.5">
          {displayFrames.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400 font-mono">
              Stack Empty
            </div>
          ) : (
            displayFrames.map((frame, index) => {
              const isTop = index === 0;
              const isBottom = index === displayFrames.length - 1;
              return (
                <div
                  key={frame.id}
                  className={`stack-frame-enter flex items-center justify-between px-3 py-2 rounded-md border text-xs font-mono tabular-nums transition-colors ${
                    isTop
                      ? isDeadEnd
                        ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                        : isVictorious
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                          : 'bg-blue-600 text-white border-blue-700 shadow-xs'
                      : isBottom
                        ? 'bg-amber-100 text-[#451A03] border-amber-300'
                        : 'bg-white text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold">
                      {isTop ? 'TOP →' : `#${stack.length - index}`}
                    </span>
                    <span className="font-semibold">{frame.label}</span>
                  </div>
                  <span
                    className={`text-[11px] ${
                      isTop ? 'text-white/85' : 'text-slate-500'
                    }`}
                  >
                    Step {frame.stepNumber}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Manual Pop Button */}
        <button
          type="button"
          onClick={onPopBacktrack}
          disabled={stack.length <= 1 || isVictorious}
          className="w-full py-2 px-4 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowUpFromLine className="w-3.5 h-3.5" />
          <span>Backtrack (Pop Top Frame)</span>
        </button>

        {/* Live Algorithm Trace Log */}
        <div className="border-t border-slate-200 pt-2.5">
          <div className="text-xs font-bold text-slate-800 mb-1.5">
            DFS & Backtracking Trace
          </div>
          <ul className="space-y-1 max-h-[120px] overflow-y-auto text-[11px] font-mono">
            {traceLog.slice(0, 6).map((entry) => {
              const tone =
                entry.type === 'PUSH'
                  ? 'text-blue-700'
                  : entry.type === 'POP' || entry.type === 'DEAD_END'
                    ? 'text-rose-700'
                    : entry.type === 'VICTORY'
                      ? 'text-emerald-700 font-semibold'
                      : entry.type === 'WALL'
                        ? 'text-amber-700'
                        : 'text-slate-600';
              return (
                <li key={entry.id} className={`${tone} leading-snug`}>
                  {entry.message}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
};
