// Advent of Code 2026 - Day 6
import { readFile } from 'fs/promises';
import { join } from 'path';
import { lines } from '../utils/input';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

function getMap(input: string) {
  // Parse input - examples:
  const inputLines = lines(input);
  const lightMap: Map<string, Set<string>> = new Map();
  for (let l of inputLines) {
    const [source, targetStr] = l.split('-');
    const targets = targetStr.split(',');
    const prev = lightMap.get(source) ?? new Set();
    lightMap.set(source, prev.union(new Set(targets)));
    // fo the reverse
    for (let t of targets) {
      const p = lightMap.get(t) ?? new Set();
      lightMap.set(t, p.add(source));
    }
  }
  return lightMap;
}

async function solvePart1(input: string): Promise<string | number> {
  const lightMap = getMap(input);

  const dist: Map<string, number> = new Map();
  const q: string[] = [];
  lightMap.forEach((v, k) => {
    if (v.size < 4) {
      q.push(k);
      dist.set(k, 0);
    }
  });

  while (q.length > 0) {
    const c = q.shift() ?? 'A';
    const d = dist.get(c) ?? 0;
    for (let t of lightMap.get(c)!) {
      if (!dist.has(t)) {
        dist.set(t, d + 1);
        q.push(t);
      }
    }
  }

  const middle = [...dist].sort((x, y) => y[1] - x[1]);

  return middle[0][0];
}

async function solvePart2(
  input: string,
  anchors: number[][],
  target: string,
): Promise<string | number> {
  const lightMap = getMap(input);

  // Distance from start to every light
  function bfs(start: string): Map<string, number> {
    const dist: Map<string, number> = new Map([[start, 0]]);
    const q = [start];
    while (q.length > 0) {
      const c = q.shift()!;
      const d = dist.get(c)!;
      for (let t of lightMap.get(c)!) {
        if (!dist.has(t)) {
          dist.set(t, d + 1);
          q.push(t);
        }
      }
    }
    return dist;
  }

  // Local grid coordinates: corner A at (0,0), corner B at (0,n)
  const n = Math.sqrt(lightMap.size) - 1;
  const corners = [...lightMap.keys()].filter((k) => lightMap.get(k)!.size === 2);
  const distA = bfs(corners[0]);
  const cornerB = corners.find((c) => distA.get(c) === n)!; // not the opposite corner (2n away)
  const distB = bfs(cornerB);
  const local = (id: string): number[] => {
    const dA = distA.get(id)!; // r + c
    const dB = distB.get(id)!; // r + (n - c)
    return [(dA + dB - n) / 2, (dA - dB + n) / 2];
  };

  // The 8 rotations/flips of a square
  const symmetries = [
    ([x, y]: number[]) => [x, y],
    ([x, y]: number[]) => [-y, x],
    ([x, y]: number[]) => [-x, -y],
    ([x, y]: number[]) => [y, -x],
    ([x, y]: number[]) => [-x, y],
    ([x, y]: number[]) => [y, x],
    ([x, y]: number[]) => [x, -y],
    ([x, y]: number[]) => [-y, -x],
  ];

  for (const sym of symmetries) {
    // Shift that puts light 1 on its target
    const [x1, y1] = sym(local('1'));
    const dx = anchors[0][0] - x1;
    const dy = anchors[0][1] - y1;
    const place = (id: string) => {
      const [x, y] = sym(local(id));
      return [x + dx, y + dy];
    };

    // Do lights 2 and 3 land on their targets too?
    const fits = ['1', '2', '3'].every((id, i) => {
      const [x, y] = place(id);
      return x === anchors[i][0] && y === anchors[i][1];
    });
    if (fits) {
      return place(target).join(',');
    }
  }

  throw new Error('no orientation fits the anchors');
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');
  const anchors = useExample
    ? [
        [11, 20],
        [10, 22],
        [12, 20],
      ]
    : [
        [47, 30],
        [29, 59],
        [56, 35],
      ];

  const inputFile = useExample ? 'example6.txt' : 'input6.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log(
      'Part 2:',
      await solvePart2(input, anchors, useExample ? '7' : '2026'),
    );
  }
}

main();
