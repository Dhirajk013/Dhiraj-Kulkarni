import React from 'react';
import { X } from 'lucide-react';

interface GameInfoModalProps {
  open: boolean;
  onClose: () => void;
}

export const GameInfoModal: React.FC<GameInfoModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border-4 border-[#451A03] rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#78350F] text-white">
          <h2 className="font-display font-bold text-base">
            How FREEDOX Works — Stack, DFS & Backtracking
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1 text-amber-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-sm text-slate-700 leading-relaxed">
          <p>
            A spider is trapped at <strong>Entrance A (0, 0)</strong> inside a square wooden
            maze and must reach <strong>Freedom Exit B</strong>.
          </p>

          <ul className="space-y-2 text-xs bg-amber-50 border border-amber-200 rounded-lg p-3.5">
            <li>
              <strong>1. Stack (LIFO — Last In, First Out):</strong> Every time the spider moves
              to an unvisited cell, that cell is <strong>PUSHED</strong> onto the top of the Stack.
            </li>
            <li>
              <strong>2. Depth-First Search (DFS):</strong> The spider dives deep down one corridor
              until it either reaches Exit B or hits a dead end surrounded by dark brown walls or
              already-visited cells.
            </li>
            <li>
              <strong>3. Backtracking (POP):</strong> When trapped in a dead end, the spider{' '}
              <strong>POPS</strong> the current cell off the Stack and retreats to the previous
              junction to try an unexplored branch.
            </li>
          </ul>

          <p className="text-xs text-slate-600">
            <strong>Controls:</strong> Use <strong>Arrow Keys / WASD</strong> or click adjacent
            open cells to steer manually, or click <strong>Run Auto-DFS</strong> to watch the
            Stack algorithm free the spider automatically!
          </p>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
            >
              Start Playing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
