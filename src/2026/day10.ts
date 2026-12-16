// Advent of Code 2026 - Day 10
import { readFile } from 'fs/promises';
import { join } from 'path';
import { charGrid, groups, findAllInGrid, DIRS_4 } from '../utils/input';
import { Point2D } from '../utils/math';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

function bfs(grid: string[][], start: Point2D): number {
  const seen = new Set<string>([`${start}`]);
  const q: { p: Point2D; s: number }[] = [{ p: start, s: 0 }];
  for (let i = 0; i < q.length; i++) {
    const { p, s } = q[i];
    const [r, c] = p;
    if (grid[r][c] === 'S') return s;
    for (const [dr, dc] of DIRS_4) {
      const nr = r + dr;
      const nc = c + dc;
      if (grid[nr]?.[nc] === undefined || grid[nr][nc] === '#') continue;
      const key = `${nr},${nc}`;
      if (seen.has(key)) continue;
      seen.add(key);
      q.push({ p: [nr, nc], s: s + 1 });
    }
  }
  throw new Error(`no shelter reachable from ${start}`);
}

async function solvePart1(input: string): Promise<string | number> {
  let product = 1;
  for (const r of groups(input)) {
    const grid = charGrid(r);
    const robots = findAllInGrid(grid, '@');
    const regionTotal = robots.reduce((sum, robot) => sum + bfs(grid, robot), 0);
    product *= regionTotal;
  }
  return product;
}

function section(grid: string[][], start: Point2D): Point2D[] {
  const seen = new Set<string>([`${start}`]);
  const q: Point2D[] = [start];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    for (const [dr, dc] of DIRS_4) {
      const nr = r + dr;
      const nc = c + dc;
      if (grid[nr]?.[nc] === undefined || grid[nr][nc] === '#') continue;
      const key = `${nr},${nc}`;
      if (seen.has(key)) continue;
      seen.add(key);
      q.push([nr, nc]);
    }
  }
  return q;
}

function robotTables(grid: string[][], robot: Point2D): { next: number[]; dist: number[] } {
  const cells = section(grid, robot);
  const index = new Map(cells.map((p, i) => [`${p}`, i]));
  const next: number[] = [];
  for (let i = 0; i < cells.length; i++) {
    const [r, c] = cells[i];
    DIRS_4.forEach(([dr, dc], d) => {
      next[i * 4 + d] = index.get(`${r + dr},${c + dc}`) ?? i;
    });
  }
  const dist = cells.map(() => -1);
  const q: number[] = [];
  cells.forEach(([r, c], i) => {
    if (grid[r][c] === 'S') {
      dist[i] = 0;
      q.push(i);
    }
  });
  for (let k = 0; k < q.length; k++) {
    const i = q[k];
    for (let d = 0; d < 4; d++) {
      const j = next[i * 4 + d];
      if (dist[j] === -1) {
        dist[j] = dist[i] + 1;
        q.push(j);
      }
    }
  }
  return { next, dist };
}

function broadcastAStar(grid: string[][], robots: Point2D[]): number {
  const tables = robots.map((r) => robotTables(grid, r));
  const h = (key: string) => {
    let m = 0;
    for (let i = 0; i < key.length; i++) m = Math.max(m, tables[i].dist[key.charCodeAt(i)]);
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
        for (let i = 0; i < key.length; i++) codes.push(tables[i].next[key.charCodeAt(i) * 4 + d]);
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
