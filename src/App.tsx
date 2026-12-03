import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  StepForward,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameInfoModal } from './components/GameInfoModal';
import { MazeBoard } from './components/MazeBoard';
import { StackPanel } from './components/StackPanel';
import {
  Coord,
  GameMode,
  GameStatus,
  MazeCell,
  SpeedSetting,
  StackFrame,
  TraceEntry,
} from './types/maze';
import {
  canMoveBetween,
  coordKey,
  formatCellName,
  generateMaze,
  getOpenNeighbors,
  isSameCoord,
} from './utils/mazeEngine';
import {
  playBumpSound,
  playPopSound,
  playPushSound,
  playVictorySound,
} from './utils/soundFx';

const SPEED_MS: Record<SpeedSetting, number> = {
  SLOW: 560,
  NORMAL: 280,
  FAST: 110,
};

const DEFAULT_SEED = 4219;

function createInitialStack(size: number): StackFrame[] {
  return [
    {
      id: 'start-0-0',
      row: 0,
      col: 0,
      stepNumber: 1,
      label: formatCellName(0, 0, size),
    },
  ];
}

function getFacingAngle(from: Coord, to: Coord): number {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  if (dr === -1) return 0;
  if (dc === 1) return 90;
  if (dr === 1) return 180;
  if (dc === -1) return 270;
  return 90;
}

export default function App() {
  const [mazeSize, setMazeSize] = useState<number>(6);
  const [grid, setGrid] = useState<MazeCell[][]>(() =>
    generateMaze(6, DEFAULT_SEED)
  );
  const [stack, setStack] = useState<StackFrame[]>(() => createInitialStack(6));
  const [visitedKeys, setVisitedKeys] = useState<Set<string>>(
    () => new Set([coordKey(0, 0)])
  );
  const [backtrackedKeys, setBacktrackedKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [facingDeg, setFacingDeg] = useState<number>(90);
  const [pushCount, setPushCount] = useState<number>(1);
  const [popCount, setPopCount] = useState<number>(0);
  const [stepCounter, setStepCounter] = useState<number>(1);
  const [wallBump, setWallBump] = useState<boolean>(false);

  const [gameMode, setGameMode] = useState<GameMode>('MANUAL');
  const [gameStatus, setGameStatus] = useState<GameStatus>('READY');
  const [speed, setSpeed] = useState<SpeedSetting>('NORMAL');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showInfoModal, setShowInfoModal] = useState<boolean>(false);

  const [traceLog, setTraceLog] = useState<TraceEntry[]>([
    {
      id: 'init',
      type: 'START',
      message: 'START: Spider placed at Entrance A (0, 0). Stack pushed.',
    },
  ]);

  const idCounterRef = useRef<number>(1);
  const nextId = () => {
    idCounterRef.current += 1;
    return `id-${idCounterRef.current}`;
  };

  const exitCoord: Coord = useMemo(
    () => ({ row: mazeSize - 1, col: mazeSize - 1 }),
    [mazeSize]
  );

  const spiderPos: Coord = useMemo(() => {
    const top = stack[stack.length - 1];
    return top ? { row: top.row, col: top.col } : { row: 0, col: 0 };
  }, [stack]);

  const isVictorious = isSameCoord(spiderPos, exitCoord);

  // Dead end when current cell has no unvisited open neighbors and is not the exit
  const isDeadEnd = useMemo(() => {
    if (isVictorious) return false;
    const neighbors = getOpenNeighbors(grid, spiderPos);
    return neighbors.every((n) => visitedKeys.has(coordKey(n.row, n.col)));
  }, [grid, spiderPos, visitedKeys, isVictorious]);

  const appendTrace = useCallback((type: TraceEntry['type'], message: string) => {
    setTraceLog((prev) => [{ id: nextId(), type, message }, ...prev.slice(0, 29)]);
  }, []);

  const resetSpiderOnly = useCallback(
    (targetSize = mazeSize) => {
      setStack(createInitialStack(targetSize));
      setVisitedKeys(new Set([coordKey(0, 0)]));
      setBacktrackedKeys(new Set());
      setFacingDeg(90);
      setPushCount(1);
      setPopCount(0);
      setStepCounter(1);
      setGameStatus('READY');
      setTraceLog([
        {
          id: nextId(),
          type: 'START',
          message: 'RESET: Spider returned to Entrance A (0, 0).',
        },
      ]);
    },
    [mazeSize]
  );

  const generateNewMaze = useCallback(
    (newSize = mazeSize) => {
      const nextGrid = generateMaze(newSize);
      setMazeSize(newSize);
      setGrid(nextGrid);
      setStack(createInitialStack(newSize));
      setVisitedKeys(new Set([coordKey(0, 0)]));
      setBacktrackedKeys(new Set());
      setFacingDeg(90);
      setPushCount(1);
      setPopCount(0);
      setStepCounter(1);
      setGameStatus('READY');
      setTraceLog([
        {
          id: nextId(),
          type: 'START',
          message: `NEW MAZE (${newSize}×${newSize}): Trapped at A (0, 0). Find Exit B!`,
        },
      ]);
    },
    [mazeSize]
  );

  const triggerWallBump = useCallback(() => {
    playBumpSound(soundEnabled);
    setWallBump(true);
    setTimeout(() => setWallBump(false), 200);
    appendTrace('WALL', 'BLOCKED: Dark brown wall blocks that direction.');
  }, [soundEnabled, appendTrace]);

  // POP top of stack (Backtracking)
  const performPopBacktrack = useCallback(() => {
    if (stack.length <= 1 || isVictorious) return;

    const popped = stack[stack.length - 1];
    const previous = stack[stack.length - 2];

    setFacingDeg(getFacingAngle(popped, previous));
    setStack((prev) => prev.slice(0, -1));
    setBacktrackedKeys((prev) => {
      const next = new Set(prev);
      next.add(coordKey(popped.row, popped.col));
      return next;
    });
    setPopCount((c) => c + 1);
    playPopSound(soundEnabled);
    appendTrace(
      'POP',
      `POP ${formatCellName(popped.row, popped.col, mazeSize)} → Backtrack to ${formatCellName(previous.row, previous.col, mazeSize)}`
    );
  }, [stack, isVictorious, soundEnabled, appendTrace, mazeSize]);

  // PUSH unvisited neighbor onto stack
  const performPushMove = useCallback(
    (target: Coord) => {
      if (isVictorious) return;
      const nextStep = stepCounter + 1;
      const key = coordKey(target.row, target.col);

      setFacingDeg(getFacingAngle(spiderPos, target));
      setStack((prev) => [
        ...prev,
        {
          id: nextId(),
          row: target.row,
          col: target.col,
          stepNumber: nextStep,
          label: formatCellName(target.row, target.col, mazeSize),
        },
      ]);
      setVisitedKeys((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
      setPushCount((c) => c + 1);
      setStepCounter(nextStep);

      if (isSameCoord(target, exitCoord)) {
        setGameStatus('VICTORY');
        playVictorySound(soundEnabled);
        appendTrace(
          'VICTORY',
          `FREEDOM! Reached Exit B (${target.row}, ${target.col}) in ${nextStep} steps!`
        );
      } else {
        playPushSound(soundEnabled);
        appendTrace(
          'PUSH',
          `PUSH ${formatCellName(target.row, target.col, mazeSize)} onto Stack`
        );
      }
    },
    [
      isVictorious,
      stepCounter,
      spiderPos,
      mazeSize,
      exitCoord,
      soundEnabled,
      appendTrace,
    ]
  );

  // Single atomic DFS step (Explore unvisited neighbor -> PUSH, else Dead End -> POP)
  const performDFSStep = useCallback(() => {
    if (isVictorious) {
      setGameStatus('VICTORY');
      return;
    }

    const openNeighbors = getOpenNeighbors(grid, spiderPos);
    const nextUnvisited = openNeighbors.find(
      (n) => !visitedKeys.has(coordKey(n.row, n.col))
    );

    if (nextUnvisited) {
      performPushMove(nextUnvisited);
    } else if (stack.length > 1) {
      performPopBacktrack();
    }
  }, [
    isVictorious,
    grid,
    spiderPos,
    visitedKeys,
    performPushMove,
    stack.length,
    performPopBacktrack,
  ]);

  // Auto-DFS Animation Loop
  useEffect(() => {
    if (gameMode !== 'AUTO_DFS' || gameStatus !== 'RUNNING' || isVictorious) {
      return;
    }
    const timer = window.setTimeout(() => {
      performDFSStep();
    }, SPEED_MS[speed]);

    return () => window.clearTimeout(timer);
  }, [gameMode, gameStatus, isVictorious, speed, performDFSStep]);

  // Manual directional movement (handles both forward PUSH and stepping back to previous Stack frame to POP)
  const handleManualMove = useCallback(
    (dr: number, dc: number) => {
      if (isVictorious) return;
      if (gameMode === 'AUTO_DFS' && gameStatus === 'RUNNING') return;

      const target: Coord = { row: spiderPos.row + dr, col: spiderPos.col + dc };
      if (
        target.row < 0 ||
        target.row >= mazeSize ||
        target.col < 0 ||
        target.col >= mazeSize
      ) {
        triggerWallBump();
        return;
      }

      if (!canMoveBetween(grid, spiderPos, target)) {
        triggerWallBump();
        return;
      }

      const prevFrame = stack.length >= 2 ? stack[stack.length - 2] : null;
      if (prevFrame && prevFrame.row === target.row && prevFrame.col === target.col) {
        performPopBacktrack();
        return;
      }

      const targetKey = coordKey(target.row, target.col);
      if (visitedKeys.has(targetKey)) {
        appendTrace(
          'DEAD_END',
          `Already visited ${formatCellName(target.row, target.col, mazeSize)}. Backtrack via Stack POP!`
        );
        playBumpSound(soundEnabled);
        return;
      }

      performPushMove(target);
    },
    [
      isVictorious,
      gameMode,
      gameStatus,
      spiderPos,
      mazeSize,
      grid,
      stack,
      visitedKeys,
      triggerWallBump,
      performPopBacktrack,
      performPushMove,
      appendTrace,
      soundEnabled,
    ]
  );

  // Cell click handler on the board
  const handleCellClick = useCallback(
    (coord: Coord) => {
      const dr = coord.row - spiderPos.row;
      const dc = coord.col - spiderPos.col;
      if (Math.abs(dr) + Math.abs(dc) !== 1) return;
      handleManualMove(dr, dc);
    },
    [spiderPos, handleManualMove]
  );

  // Keyboard navigation (Arrow keys / WASD + Space for DFS step)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showInfoModal) {
        if (e.key === 'Escape') setShowInfoModal(false);
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        handleManualMove(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleManualMove(0, 1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleManualMove(1, 0);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleManualMove(0, -1);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        performPopBacktrack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showInfoModal, handleManualMove, performPopBacktrack]);

  const handleToggleAutoDFS = () => {
    if (isVictorious) {
      resetSpiderOnly();
      setGameMode('AUTO_DFS');
      setGameStatus('RUNNING');
      return;
    }
    if (gameMode === 'AUTO_DFS' && gameStatus === 'RUNNING') {
      setGameStatus('PAUSED');
    } else {
      setGameMode('AUTO_DFS');
      setGameStatus('RUNNING');
    }
  };

  return (
    <div className="min-h-screen arena-green-bg text-slate-900 flex flex-col">
      {/* Top Bar (Clean 3-Zone Contract) */}
      <header className="bg-[#0F3D22]/95 border-b border-emerald-800/80 px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <div className="font-display font-extrabold text-xl sm:text-2xl tracking-tight text-amber-300 whitespace-nowrap shrink-0">
          FREEDOX
        </div>

        {/* Zone 2: Clean Single-Line Controls */}
        <nav
          aria-label="Maze controls"
          className="hidden md:flex items-center gap-6 text-xs font-semibold text-emerald-100"
        >
          <button
            type="button"
            onClick={() => {
              setGameMode('MANUAL');
              setGameStatus('READY');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              gameMode === 'MANUAL' ? 'text-amber-300 underline underline-offset-4' : ''
            }`}
          >
            Play Manually
          </button>
          <button
            type="button"
            onClick={() => setGameMode('AUTO_DFS')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              gameMode === 'AUTO_DFS' ? 'text-amber-300 underline underline-offset-4' : ''
            }`}
          >
            Auto DFS Solver
          </button>
          <button
            type="button"
            onClick={() => resetSpiderOnly()}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset Spider
          </button>
          <button
            type="button"
            onClick={() => setShowInfoModal(true)}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            How It Works
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => generateNewMaze(mazeSize)}
            className="px-4 py-2 text-xs font-bold bg-amber-400 text-slate-950 rounded-lg hover:bg-amber-300 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>New Maze</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-3 sm:px-6 py-4 flex flex-col gap-4">
        {/* Story & Colorful Action Control Bar */}
        <section className="bg-white/95 border-[3px] border-[#451A03] rounded-xl px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h1 className="font-display font-bold text-base sm:text-lg text-[#451A03]">
              Free the Spider — Stack, DFS & Backtracking
            </h1>
            <p className="text-xs text-slate-600">
              Guide the trapped spider from Entrance A to Freedom Exit B ·{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800">
                Maze {mazeSize}×{mazeSize}
              </span>{' '}
              ·{' '}
              <span
                className={`font-semibold ${
                  isVictorious
                    ? 'text-emerald-700'
                    : isDeadEnd
                      ? 'text-rose-700'
                      : 'text-blue-700'
                }`}
              >
                {isVictorious
                  ? '★ Spider Freed at Exit B!'
                  : isDeadEnd
                    ? '▲ Dead End — Pop Stack to Backtrack'
                    : gameMode === 'AUTO_DFS' && gameStatus === 'RUNNING'
                      ? '● Auto-DFS Exploring...'
                      : '● Ready at Maze'}
              </span>
            </p>
          </div>

          {/* Colorful Interactive Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAutoDFS}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs ${
                gameMode === 'AUTO_DFS' && gameStatus === 'RUNNING'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {gameMode === 'AUTO_DFS' && gameStatus === 'RUNNING' ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause DFS</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Auto-DFS</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setGameStatus('PAUSED');
                performDFSStep();
              }}
              disabled={isVictorious}
              className="px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <StepForward className="w-3.5 h-3.5" />
              <span>Step DFS</span>
            </button>

            <button
              type="button"
              onClick={() => resetSpiderOnly()}
              className="px-3 py-2 text-xs font-bold rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            {/* Grid Size Selector */}
            <div className="flex items-center bg-slate-100 border border-slate-300 rounded-lg p-0.5">
              {[5, 6, 7, 8].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => generateNewMaze(sz)}
                  className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md transition-colors cursor-pointer ${
                    mazeSize === sz
                      ? 'bg-[#78350F] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>

            {/* Speed Selector */}
            <div className="flex items-center bg-slate-100 border border-slate-300 rounded-lg p-0.5">
              {(['SLOW', 'NORMAL', 'FAST'] as SpeedSetting[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeed(sp)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                    speed === sp
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sp === 'SLOW' ? 'Slow' : sp === 'NORMAL' ? 'Normal' : 'Fast'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="p-2 rounded-lg bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowInfoModal(true)}
              aria-label="Open Stack & DFS Guide"
              className="p-2 rounded-lg bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 cursor-pointer md:hidden"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Victory Banner when Spider Reaches Freedom Exit B */}
        {isVictorious && (
          <section className="bg-emerald-50 border-[3px] border-emerald-600 rounded-xl px-4 py-3 shadow-md flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Trophy className="w-6 h-6 text-emerald-700 shrink-0" />
              <div>
                <h2 className="font-display font-bold text-base text-emerald-950">
                  Spider Freed! Reached Exit B ({exitCoord.row}, {exitCoord.col})
                </h2>
                <p className="text-xs text-emerald-800 font-mono tabular-nums">
                  Final Path Length: {stack.length} cells · Pushes: {pushCount} · Backtracks (Pops):{' '}
                  {popCount}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => resetSpiderOnly()}
                className="px-3.5 py-2 text-xs font-bold bg-white border border-emerald-400 text-emerald-900 rounded-lg hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
              >
                Replay Maze
              </button>
              <button
                type="button"
                onClick={() => generateNewMaze(mazeSize)}
                className="px-4 py-2 text-xs font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
              >
                Play Again (New Maze)
              </button>
            </div>
          </section>
        )}

        {/* Two-Zone Center Maze & Right Stack Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Center Maze Column */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
            <MazeBoard
              grid={grid}
              stack={stack}
              visitedKeys={visitedKeys}
              backtrackedKeys={backtrackedKeys}
              spiderPos={spiderPos}
              facingDeg={facingDeg}
              isDeadEnd={isDeadEnd}
              isVictorious={isVictorious}
              wallBump={wallBump}
              gameMode={gameMode}
              onCellClick={handleCellClick}
            />

            {/* Manual Directional Controls & Keyboard Hint Bar */}
            <div className="bg-white/95 border-[3px] border-[#451A03] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-700 font-medium">
                Use <strong>Arrow Keys / WASD</strong> or click glowing adjacent cells to move.
                Press <strong>Backspace</strong> to POP Stack.
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Move Left"
                  onClick={() => handleManualMove(0, -1)}
                  disabled={isVictorious}
                  className="p-2 rounded-lg bg-sky-100 border border-sky-300 text-sky-900 hover:bg-sky-200 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Move Up"
                  onClick={() => handleManualMove(-1, 0)}
                  disabled={isVictorious}
                  className="p-2 rounded-lg bg-sky-100 border border-sky-300 text-sky-900 hover:bg-sky-200 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Move Down"
                  onClick={() => handleManualMove(1, 0)}
                  disabled={isVictorious}
                  className="p-2 rounded-lg bg-sky-100 border border-sky-300 text-sky-900 hover:bg-sky-200 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Move Right"
                  onClick={() => handleManualMove(0, 1)}
                  disabled={isVictorious}
                  className="p-2 rounded-lg bg-sky-100 border border-sky-300 text-sky-900 hover:bg-sky-200 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right-Side Stack Panel */}
          <div className="lg:col-span-5 xl:col-span-4">
            <StackPanel
              stack={stack}
              pushCount={pushCount}
              popCount={popCount}
              isDeadEnd={isDeadEnd}
              isVictorious={isVictorious}
              traceLog={traceLog}
              onPopBacktrack={performPopBacktrack}
            />
          </div>
        </div>
      </main>

      <GameInfoModal open={showInfoModal} onClose={() => setShowInfoModal(false)} />
    </div>
  );
}
