// Advent of Code 2026 - Day 10
import { readFile } from 'fs/promises';
import { join } from 'path';
import { charGrid, groups, findAllInGrid, DIRS_4 } from '../utils/input';
import { Point2D } from '../utils/math';
import { gridBfs } from '../utils/search';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

const open = (cell: string) => cell !== '#';

// Steps from every cell to its nearest shelter (Infinity if none reachable)
function shelterDist(grid: string[][]): number[][] {
  return gridBfs(grid, findAllInGrid(grid, 'S'), open).dist;
}

async function solvePart1(input: string): Promise<string | number> {
  let product = 1;
  for (const region of groups(input)) {
    const grid = charGrid(region);
    const dist = shelterDist(grid);
    const regionTotal = findAllInGrid(grid, '@').reduce((sum, [r, c]) => {
      if (dist[r][c] === Infinity) {
        throw new Error(`no shelter reachable from ${r},${c}`);
      }
      return sum + dist[r][c];
    }, 0);
    product *= regionTotal;
  }
  return product;
}

// Index the robot's section (robot = index 0): next[i * 4 + d] is where a
// move in direction d lands (itself if blocked), dist[i] the steps to the
// nearest shelter (-1 if none)
function robotTables(
  grid: string[][],
  robot: Point2D,
  sDist: number[][],
): { next: number[]; dist: number[] } {
  const cells = gridBfs(grid, [robot], open).order;
  const index = new Map(cells.map((p, i) => [`${p}`, i]));
  const next: number[] = [];
  for (let i = 0; i < cells.length; i++) {
    const [r, c] = cells[i];
    DIRS_4.forEach(([dr, dc], d) => {
      next[i * 4 + d] = index.get(`${r + dr},${c + dc}`) ?? i;
    });
  }
  const dist = cells.map(([r, c]) =>
    sDist[r][c] === Infinity ? -1 : sDist[r][c],
  );
  return { next, dist };
}

function broadcastAStar(grid: string[][], robots: Point2D[]): number {
  const sDist = shelterDist(grid);
  const tables = robots.map((r) => robotTables(grid, r, sDist));
  const h = (key: string) => {
    let m = 0;
    for (let i = 0; i < key.length; i++)
      m = Math.max(m, tables[i].dist[key.charCodeAt(i)]);
    return m;
  };

  const startKey = String.fromCharCode(...robots.map(() => 0));
  const bestG = new Map<string, number>([[startKey, 0]]);
  const buckets: string[][] = [];
  const push = (key: string, f: number) => (buckets[f] ??= []).push(key);
  push(startKey, h(startKey));

  for (let f = 0; f < buckets.length; f++) {
    const bucket = buckets[f];
    if (!bucket) continue;
    for (let b = 0; b < bucket.length; b++) {
      const key = bucket[b];
      const g = bestG.get(key)!;
      const hk = h(key);
      if (g + hk !== f) continue;
      if (hk === 0) return g;
      for (let d = 0; d < 4; d++) {
        const codes: number[] = [];
        for (let i = 0; i < key.length; i++)
          codes.push(tables[i].next[key.charCodeAt(i) * 4 + d]);
        const nk = String.fromCharCode(...codes);
        const ng = g + 1;
        if ((bestG.get(nk) ?? Infinity) <= ng) continue;
        bestG.set(nk, ng);
        push(nk, ng + h(nk));
      }
    }
    buckets[f] = [];
  }
  throw new Error('no solution');
}

async function solvePart2(input: string): Promise<string | number> {
  let product = 1;
  for (const r of groups(input)) {
    const grid = charGrid(r);
    product *= broadcastAStar(grid, findAllInGrid(grid, '@'));
  }
  return product;
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example10.txt' : 'input10.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
