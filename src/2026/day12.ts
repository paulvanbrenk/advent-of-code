// Advent of Code 2026 - Day 12
import { readFile } from 'fs/promises';
import { join } from 'path';
import {
  charGrid,
  DIRS_4,
  forEachGridNeighbor,
  groups,
} from '../utils/input';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

type Room = {
  name: string;
  expand: string[][]; // recursive mode: grid of room names
  mundane: string[][]; // mundane mode: grid of '#' / '.'
};

type Rooms = Map<string, Room>;

const HEADER_RE = /^Room "(.)":$/;

// Input is a flat sequence of blank-line-separated blocks:
//   Room "X":  /  name grid  /  wall grid  /  Room "Y":  / ...
// Rooms are separated by two blank lines, so trim and drop empty blocks.
function parse(input: string): Rooms {
  const blocks = groups(input)
    .map((g) => g.trim())
    .filter((g) => g.length > 0);

  if (blocks.length % 3 !== 0) {
    throw new Error(`Expected blocks in triples, got ${blocks.length}`);
  }

  const rooms: Rooms = new Map();
  for (let i = 0; i < blocks.length; i += 3) {
    const m = blocks[i].match(HEADER_RE);
    if (!m) throw new Error(`Bad room header: ${blocks[i]}`);
    const name = m[1];
    rooms.set(name, {
      name,
      expand: charGrid(blocks[i + 1]),
      mundane: charGrid(blocks[i + 2]),
    });
  }
  return rooms;
}

function getRoom(rooms: Rooms, name: string): Room {
  const room = rooms.get(name);
  if (!room) throw new Error(`Unknown room: ${name}`);
  return room;
}

// Doors sit in the middle of each edge. Port index matches DIRS_4 order:
// 0 = N (up), 1 = E (right), 2 = S (down), 3 = W (left).
const PORT_NAMES = ['N', 'E', 'S', 'W'] as const;

// 4x4 matrix: dist[a][b] = steps from door a to door b (Infinity if unreachable)
type PortDist = number[][];

function doorPos(size: number, port: number): [number, number] {
  const mid = Math.floor(size / 2);
  return [
    [0, mid],
    [mid, size - 1],
    [size - 1, mid],
    [mid, 0],
  ][port] as [number, number];
}

// Plain BFS over '.' cells; returns distance grid (Infinity = unreachable)
function bfs(grid: string[][], [sr, sc]: [number, number]): number[][] {
  const dist = grid.map((row) => row.map(() => Infinity));
  dist[sr][sc] = 0;
  const queue: [number, number][] = [[sr, sc]];
  for (let i = 0; i < queue.length; i++) {
    const [r, c] = queue[i];
    forEachGridNeighbor(
      grid,
      r,
      c,
      (nr, nc, cell) => {
        if (cell === '.' && dist[nr][nc] === Infinity) {
          dist[nr][nc] = dist[r][c] + 1;
          queue.push([nr, nc]);
        }
      },
      DIRS_4,
    );
  }
  return dist;
}

function mundanePortDist(mundane: string[][]): PortDist {
  const size = mundane.length;
  return [0, 1, 2, 3].map((from) => {
    const dist = bfs(mundane, doorPos(size, from));
    return [0, 1, 2, 3].map((to) => {
      const [r, c] = doorPos(size, to);
      return dist[r][c];
    });
  });
}

function formatPortDist(d: PortDist): string {
  const pairs: string[] = [];
  for (let a = 0; a < 4; a++) {
    for (let b = a + 1; b < 4; b++) {
      if (d[a][b] !== Infinity) {
        pairs.push(`${PORT_NAMES[a]}${PORT_NAMES[b]}=${d[a][b]}`);
      }
    }
  }
  return pairs.length ? pairs.join(' ') : '(dead)';
}

// Minimal binary min-heap keyed on priority
class MinHeap<T> {
  private items: { pri: number; value: T }[] = [];

  get size(): number {
    return this.items.length;
  }

  push(pri: number, value: T): void {
    const a = this.items;
    a.push({ pri, value });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].pri <= a[i].pri) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }

  pop(): { pri: number; value: T } | undefined {
    const a = this.items;
    if (a.length === 0) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].pri < a[m].pri) m = l;
        if (r < a.length && a[r].pri < a[m].pri) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

// Level k of a room: its expand grid where each cell is a level k-1 block,
// i.e. a 4-door node whose door-to-door costs come from `prev`.
// Nodes are (row, col, port), encoded as (row * size + col) * 4 + port.
function expandedPortDist(
  room: Room,
  prev: Map<string, PortDist>,
): PortDist {
  const grid = room.expand;
  const size = grid.length;
  const node = (r: number, c: number, p: number) => (r * size + c) * 4 + p;

  // Block door p is door p of the middle cell on that edge
  const blockDoors = [0, 1, 2, 3].map((p) => {
    const [r, c] = doorPos(size, p);
    return node(r, c, p);
  });

  const dijkstra = (start: number): number[] => {
    const dist = new Array<number>(size * size * 4).fill(Infinity);
    dist[start] = 0;
    const heap = new MinHeap<number>();
    heap.push(0, start);

    const relax = (n: number, d: number) => {
      if (d < dist[n]) {
        dist[n] = d;
        heap.push(d, n);
      }
    };

    while (heap.size > 0) {
      const { pri: d, value: n } = heap.pop()!;
      if (d > dist[n]) continue;
      const p = n % 4;
      const cell = (n - p) / 4;
      const r = Math.floor(cell / size);
      const c = cell % size;

      // Walk through this cell to another of its doors
      const inner = prev.get(grid[r][c])!;
      for (let q = 0; q < 4; q++) {
        if (q !== p && inner[p][q] !== Infinity) {
          relax(node(r, c, q), d + inner[p][q]);
        }
      }

      // Step through the door into the facing door of the neighbouring cell
      const [dr, dc] = DIRS_4[p];
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        relax(node(nr, nc, (p + 2) % 4), d + 1);
      }
    }
    return dist;
  };

  return blockDoors.map((from) => {
    const dist = dijkstra(from);
    return blockDoors.map((to) => dist[to]);
  });
}

// levels[k] = door-to-door distances of every room at level k
// (level 0 = mundane tile, level 1 = expand grid of mundane tiles, ...)
function buildLevels(rooms: Rooms, maxLevel: number): Map<string, PortDist>[] {
  const level0 = new Map<string, PortDist>();
  for (const room of rooms.values()) {
    level0.set(room.name, mundanePortDist(room.mundane));
  }

  const levels = [level0];
  for (let k = 1; k <= maxLevel; k++) {
    const next = new Map<string, PortDist>();
    for (const room of rooms.values()) {
      next.set(room.name, expandedPortDist(room, levels[k - 1]));
    }
    levels.push(next);
  }
  return levels;
}

// Start map is T's expand grid (level 1); each expansion adds a level
const EXPANSIONS = 8;
const W = 3;
const E = 1;

async function solvePart1(input: string): Promise<string | number> {
  const rooms = parse(input);
  const maxLevel = EXPANSIONS + 1;
  const levels = buildLevels(rooms, maxLevel);

  for (let k = 0; k <= maxLevel; k++) {
    console.log(`level ${k} T: ${formatPortDist(levels[k].get('T')!)}`);
  }

  const start = getRoom(rooms, 'T');
  return levels[maxLevel].get(start.name)![W][E];
}

async function solvePart2(input: string): Promise<string | number> {
  // TODO: Implement Part 2
  return 0;
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example12.txt' : 'input12.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
