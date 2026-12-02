// Advent of Code 2026 - Day 2
import { readFile } from 'fs/promises';
import { join } from 'path';
import { lines, charGrid } from '../utils/input';

const waypoints = 'roygbv';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

function travel(input: string): number {
  // Parse input - examples:
  let distance = 0;

  let position = 0;

  for (let i of input) {
    const idx = waypoints.indexOf(i);

    // moved forward
    if (idx > position) {
      distance += idx - position;
      position = idx;
      continue;
    }

    if (idx === position) {
      distance += waypoints.length;
      continue;
    }

    if (idx < position) {
      distance += idx - position + waypoints.length;
      position = idx;
      continue;
    }
  }

  return distance;
}

async function solvePart1(input: string): Promise<string | number> {
  return travel(input);
}

async function solvePart2(input: string): Promise<string | number> {
  // sort input

  const sorted = input
    .split('')
    .sort((x, y) => {
      const l = waypoints.indexOf(x);
      const r = waypoints.indexOf(y);

      const diff = r - l;

      return l === 0 || r === 0 ? -1 * diff : diff;
    })
    .join('');

  console.log(sorted);

  return travel(sorted);
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example2.txt' : 'input2.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
