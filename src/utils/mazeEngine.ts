import { Coord, MazeCell } from '../types/maze';

export function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function isSameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function formatCellName(row: number, col: number, size: number): string {
  if (row === 0 && col === 0) return `A (${row}, ${col})`;
  if (row === size - 1 && col === size - 1) return `B (${row}, ${col})`;
  return `(${row}, ${col})`;
}

/**
 * Generates a square maze using randomized DFS + Stack (Recursive Backtracker).
 * Optionally accepts a deterministic seed so the initial board always offers
 * great DFS + Backtracking dead-end demonstrations.
 */
export function generateMaze(size: number, seed?: number): MazeCell[][] {
  let rngState = seed ?? Math.floor(Math.random() * 1_000_000) + 1;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) % 4294967296;
    return rngState / 4294967296;
  };

  const grid: MazeCell[][] = Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => ({
      row,
      col,
      walls: { top: true, right: true, bottom: true, left: true },
    }))
  );

  const visited = new Set<string>();
  const stack: Coord[] = [{ row: 0, col: 0 }];
  visited.add(coordKey(0, 0));

  const dirs = [
    { dr: -1, dc: 0, wallA: 'top' as const, wallB: 'bottom' as const },
    { dr: 0, dc: 1, wallA: 'right' as const, wallB: 'left' as const },
    { dr: 1, dc: 0, wallA: 'bottom' as const, wallB: 'top' as const },
    { dr: 0, dc: -1, wallA: 'left' as const, wallB: 'right' as const },
  ];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const unvisitedNeighbors = dirs
      .map((d) => ({
        ...d,
        nr: current.row + d.dr,
        nc: current.col + d.dc,
      }))
      .filter(
        ({ nr, nc }) =>
          nr >= 0 &&
          nr < size &&
          nc >= 0 &&
          nc < size &&
          !visited.has(coordKey(nr, nc))
      );

    if (unvisitedNeighbors.length === 0) {
      stack.pop();
    } else {
      const pick =
        unvisitedNeighbors[Math.floor(nextRand() * unvisitedNeighbors.length)];
      grid[current.row][current.col].walls[pick.wallA] = false;
      grid[pick.nr][pick.nc].walls[pick.wallB] = false;
      visited.add(coordKey(pick.nr, pick.nc));
      stack.push({ row: pick.nr, col: pick.nc });
    }
  }

  return grid;
}

/**
 * Returns open neighboring cells in standard DFS exploration order:
 * East (right), South (down), West (left), North (up).
 */
export function getOpenNeighbors(grid: MazeCell[][], pos: Coord): Coord[] {
  const size = grid.length;
  const cell = grid[pos.row]?.[pos.col];
  if (!cell) return [];

  const result: Coord[] = [];
  if (!cell.walls.right && pos.col + 1 < size) {
    result.push({ row: pos.row, col: pos.col + 1 });
  }
  if (!cell.walls.bottom && pos.row + 1 < size) {
    result.push({ row: pos.row + 1, col: pos.col });
  }
  if (!cell.walls.left && pos.col - 1 >= 0) {
    result.push({ row: pos.row, col: pos.col - 1 });
  }
  if (!cell.walls.top && pos.row - 1 >= 0) {
    result.push({ row: pos.row - 1, col: pos.col });
  }
  return result;
}

export function canMoveBetween(
  grid: MazeCell[][],
  from: Coord,
  to: Coord
): boolean {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  if (Math.abs(dr) + Math.abs(dc) !== 1) return false;
  const cell = grid[from.row]?.[from.col];
  if (!cell) return false;
  if (dr === -1) return !cell.walls.top;
  if (dr === 1) return !cell.walls.bottom;
  if (dc === 1) return !cell.walls.right;
  if (dc === -1) return !cell.walls.left;
  return false;
}
