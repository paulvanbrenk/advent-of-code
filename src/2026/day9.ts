// Advent of Code 2026 - Day 9
import { readFile } from 'fs/promises';
import { join } from 'path';
import { charGrid, DIR_BITS, DIR_OFFSETS, Direction } from '../utils/input';
import { Point2D } from '../utils/math';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

const COST: Record<string, number> = {
  '|': 2,
  '-': 3,
  F: 5,
  '7': 7,
  J: 13,
  L: 11,
};

function calcCost(grid: string[][]): number {
  let cost = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const ch = grid[r][c];

      const up = COST[ch];
      if (up != null) {
        cost += up * (1 + r + c * 1000);
      }
    }
  }

  return cost;
}

function fillGrid(input: string, singleLoop: boolean): string[][] {
  const grid = charGrid(input);

  const { left, up, right, down } = DIR_BITS;
  const CELL_EDGES: Record<string, number> = {
    '.': left | up | right | down,
    '#': 0,
    '|': up | down,
    '-': left | right,
    F: right | down,
    '7': left | down,
    J: left | up,
    L: up | right,
  };

  const EDGES_TO_CELL: Record<number, string> = {
    [up | down]: '|',
    [left | right]: '-',
    [right | down]: 'F',
    [left | down]: '7',
    [left | up]: 'J',
    [up | right]: 'L',
  };

  type Edges = { must: number; may: number };
  const NO_EDGES: Edges = { must: 0, may: 0 };
  const edgeGrid: Edges[][] = grid.map((row) => row.map(() => NO_EDGES));

  const q: Point2D[] = [];

  const DIRS: Direction[] = ['left', 'up', 'right', 'down'];
  const OPP_IDX = [2, 3, 0, 1];
  const W = grid[0].length;
  const stubKey = (r: number, c: number, i: number) => (r * W + c) * 4 + i;
  function stubTarget(k: number): Point2D {
    const i = k % 4;
    const cell = (k - i) / 4;
    const [dr, dc] = DIR_OFFSETS[DIRS[i]];
    return [Math.floor(cell / W) + dr, (cell % W) + dc];
  }
  const partner = new Map<number, number>();
  function link(a: number, b: number) {
    partner.set(a, b);
    partner.set(b, a);
  }

  let dotCount = 0;

  const canClose = (cellsUsed: number) =>
    partner.size === 2 && dotCount === cellsUsed;

  function edgesInto(r: number, c: number): Edges {
    if (grid[r][c] !== '.') {
      return NO_EDGES;
    }
    let must = 0;
    let may = 0;
    const mustStubs: number[] = [];
    for (let i = 0; i < 4; i++) {
      const [dr, dc] = DIR_OFFSETS[DIRS[i]];
      const n = grid[r + dr]?.[c + dc];
      if (n == null) {
        continue;
      }
      if (n === '.') {
        may |= 1 << i;
      } else if (CELL_EDGES[n] & (1 << OPP_IDX[i])) {
        must |= 1 << i;
        may |= 1 << i;
        mustStubs.push(stubKey(r + dr, c + dc, OPP_IDX[i]));
      }
    }

    if (singleLoop) {
      if (
        mustStubs.length === 2 &&
        partner.get(mustStubs[0]) === mustStubs[1] &&
        !canClose(1)
      ) {
        return { must, may: 0 };
      }
      for (const s of mustStubs) {
        const p = partner.get(s);
        if (p === undefined) {
          continue;
        }
        const [pr, pc] = stubTarget(p);
        for (let i = 0; i < 4; i++) {
          const [dr, dc] = DIR_OFFSETS[DIRS[i]];
          if (
            pr === r + dr &&
            pc === c + dc &&
            !(must & (1 << i)) &&
            !canClose(2)
          ) {
            may &= ~(1 << i);
          }
        }
      }
    }
    return { must, may };
  }

  function decide({ must, may }: Edges): string | undefined {
    return EDGES_TO_CELL[must] ?? EDGES_TO_CELL[may];
  }

  function refresh(r: number, c: number) {
    if (grid[r]?.[c] === '.') {
      edgeGrid[r][c] = edgesInto(r, c);
      q.push([r, c]);
    }
  }
  function refreshAround(r: number, c: number) {
    refresh(r, c);
    for (const d of DIRS) {
      const [dr, dc] = DIR_OFFSETS[d];
      refresh(r + dr, c + dc);
    }
  }

  function updateLinks(r: number, c: number, ch: string) {
    const fars: number[] = [];
    const used: number[] = [];
    for (let i = 0; i < 4; i++) {
      if (!(CELL_EDGES[ch] & (1 << i))) {
        continue;
      }
      const [dr, dc] = DIR_OFFSETS[DIRS[i]];
      const n = grid[r + dr]?.[c + dc];
      if (n === '.') {
        fars.push(stubKey(r, c, i)); // new open end
      } else {
        const s = stubKey(r + dr, c + dc, OPP_IDX[i]);
        used.push(s);
        fars.push(partner.get(s)!);
      }
    }
    for (const s of used) {
      partner.delete(s);
    }
    if (used.length === 2 && fars[0] === used[1]) {
      return;
    }
    link(fars[0], fars[1]);
    for (const f of fars) {
      const [fr, fc] = stubTarget(f);
      refresh(fr, fc);
    }
  }

  function place(r: number, c: number, ch: string) {
    grid[r][c] = ch;
    edgeGrid[r][c] = NO_EDGES;
    dotCount--;
    if (singleLoop) {
      updateLinks(r, c, ch);
      if (dotCount <= 2) {
        for (let rr = 0; rr < grid.length; rr++) {
          for (let cc = 0; cc < grid[rr].length; cc++) {
            refresh(rr, cc);
          }
        }
      }
    }
    refreshAround(r, c);
  }

  const popcount = (n: number) =>
    (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1) + ((n >> 3) & 1);

  const isStuck = ({ must, may }: Edges) =>
    popcount(must) > 2 || popcount(may) < 2;

  function propagate(): boolean {
    while (q.length > 0) {
      const [r, c] = q.shift()!;
      if (grid[r][c] !== '.') {
        continue;
      }
      if (isStuck(edgeGrid[r][c])) {
        return false;
      }
      const ch = decide(edgeGrid[r][c]);
      if (ch != null) {
        place(r, c, ch);
      }
    }
    return true;
  }

  function linkInputPaths() {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const edges = CELL_EDGES[grid[r][c]];
        if (grid[r][c] === '.' || !edges) {
          continue;
        }
        for (let i = 0; i < 4; i++) {
          const [dr, dc] = DIR_OFFSETS[DIRS[i]];
          if (!(edges & (1 << i)) || grid[r + dr]?.[c + dc] !== '.') {
            continue;
          }
          const start = stubKey(r, c, i);
          if (partner.has(start)) {
            continue;
          }
          let [cr, cc, from] = [r, c, i];
          for (;;) {
            const e = CELL_EDGES[grid[cr][cc]];
            const j = [0, 1, 2, 3].find((k) => k !== from && e & (1 << k))!;
            const [jr, jc] = DIR_OFFSETS[DIRS[j]];
            const n = grid[cr + jr]?.[cc + jc];
            if (n === '.') {
              link(start, stubKey(cr, cc, j));
              break;
            }
            if (n == null || !(CELL_EDGES[n] & (1 << OPP_IDX[j]))) {
              throw new Error(`broken trace at ${cr},${cc}`);
            }
            [cr, cc, from] = [cr + jr, cc + jc, OPP_IDX[j]];
          }
        }
      }
    }
  }

  for (const row of grid) {
    dotCount += row.filter((ch) => ch === '.').length;
  }
  if (singleLoop) {
    linkInputPaths();
  }
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      refresh(r, c);
    }
  }

  if (!propagate()) {
    throw new Error('no way to fill the grid');
  }
  if (singleLoop && (dotCount > 0 || partner.size > 0)) {
    throw new Error(`stuck with ${dotCount} cells left to fill`);
  }

  return grid;
}

async function solvePart1(input: string): Promise<string | number> {
  return calcCost(fillGrid(input, false));
}

async function solvePart2(input: string): Promise<string | number> {
  return calcCost(fillGrid(input, true));
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example9.txt' : 'input9.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
