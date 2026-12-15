// Advent of Code 2026 - Day 7
import { readFile } from 'fs/promises';
import { join } from 'path';
import { mapLines } from '../utils/input';
import { gaussianElimination, Point2D } from '../utils/math';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

function findLocation(input: string, target: string) {
  const inputLines: [string, string][] = mapLines(input, (l) => {
    return l.split(' is ') as [string, string];
  });

  const map: Map<string, string> = new Map(inputLines);
  const coords: Map<string, Point2D> = new Map();

  const q: string[] = [target];
  let cnt = 0;
  while (q.length > 0 && cnt++ < 5000) {
    const p = q.at(-1)!;
    const instruction = map.get(p);
    if (instruction == null) {
      console.log('what??', p);
      break;
    }
    if (instruction.startsWith('at ')) {
      q.pop();
      // got coords
      const [x, y] = instruction.substring('at '.length).split(',').map(Number);
      coords.set(p, [x, y]);
      continue;
    }
    if (instruction.startsWith('between ')) {
      const [l, r] = instruction.substring('between '.length).split(' and ');
      // check if both have coords
      const lc = coords.get(l);
      const rc = coords.get(r);
      if (lc != null && rc != null) {
        q.pop();
        const x = (lc[0] + rc[0]) / 2;
        const y = (lc[1] + rc[1]) / 2;
        coords.set(p, [x, y]);
        continue;
      }
      if (lc == null) {
        q.push(l);
      }
      if (rc == null) {
        q.push(r);
      }
      continue;
    }
    if (instruction.includes(' from ')) {
      const [c, , src] = instruction.split(' ');
      const sCoords = coords.get(src);
      if (sCoords != null) {
        q.pop();
        const [dx, dy] = c.split(',').map(Number);
        const pCoords: [number, number] = [sCoords[0] + dx, sCoords[1] + dy];
        coords.set(p, pCoords);
        continue;
      }
      q.push(src);
      continue;
    }
  }

  return `${coords.get(target) ?? 'ERROR'}`;
}

// Treat every line as a linear equation and solve them all at once
// (Gaussian elimination). x and y are independent, so solve each separately.
function solveSystem(input: string, target: string) {
  const ids = new Map<string, number>();
  const id = (name: string) => {
    if (!ids.has(name)) ids.set(name, ids.size);
    return ids.get(name)!;
  };

  // each equation: list of [variable, coefficient], = [cx, cy]
  const eqs: { terms: [number, number][]; c: Point2D }[] = mapLines(
    input,
    (l) => {
      const [n, rest] = l.split(' is ');
      if (rest.startsWith('at ')) {
        const [x, y] = rest.substring('at '.length).split(',').map(Number);
        return { terms: [[id(n), 1]], c: [x, y] };
      }
      if (rest.startsWith('between ')) {
        const [a, b] = rest.substring('between '.length).split(' and ');
        // 2N - A - B = 0
        return {
          terms: [
            [id(n), 2],
            [id(a), -1],
            [id(b), -1],
          ],
          c: [0, 0],
        };
      }
      // N - S = d
      const [d, , src] = rest.split(' ');
      const [dx, dy] = d.split(',').map(Number);
      return {
        terms: [
          [id(n), 1],
          [id(src), -1],
        ],
        c: [dx, dy],
      };
    },
  );

  const t = ids.get(target);
  if (t == null) {
    return 'ERROR: unknown target';
  }

  // one system per axis: rows are [...coefficients, constant]
  const N = ids.size;
  const coord = [0, 1].map((axis) => {
    const matrix = eqs.map(({ terms, c }) => {
      const row = Array.from<number>({ length: N + 1 }).fill(0);
      for (const [v, k] of terms) row[v] += k;
      row[N] = c[axis];
      return row;
    });
    const { matrix: m, pivotCols, pivotRows } = gaussianElimination(matrix);
    const i = pivotCols.indexOf(t);
    if (i < 0) {
      return null;
    } // target is a free variable
    const row = m[pivotRows[i]];
    // still tied to some free variable -> not determined
    if (row.some(([num], j) => j < N && j !== t && num !== 0)) {
      return null;
    }
    const [rn, rd] = row[N];
    const [tn, td] = row[t];
    return (rn * td) / (rd * tn);
  });

  if (coord.some((v) => v == null)) {
    return 'ERROR: not determined';
  }
  return coord.join(',');
}

async function solvePart1(input: string): Promise<string | number> {
  // Parse input - examples:

  return findLocation(input, 'SHOVEL');
}

async function solvePart2(input: string): Promise<string | number> {
  return solveSystem(input, 'X');
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example7.txt' : 'input7.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
