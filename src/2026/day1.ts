// Advent of Code 2026 - Day 1
import { readFile } from 'fs/promises';
import { join } from 'path';
import { lines, charGrid } from '../utils/input';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

function createSortedMap(
  input: string,
  fn: (x: [string, number], y: [string, number]) => number,
) {
  // Parse input - examples:
  const inputLines = lines(input);

  // maybe heap

  const map = inputLines.reduce((a, c) => {
    const current = a.get(c) ?? 0;
    return a.set(c, current + 1);
  }, new Map<string, number>());

  return map.entries().toArray().toSorted(fn);
}

async function solvePart1(input: string): Promise<string | number> {
  const sorted = createSortedMap(input, (x, y) => y[1] - x[1]);

  return Number(sorted[0][0]) * Number(sorted[1][0]) * Number(sorted[2][0]);
}

async function solvePart2(input: string): Promise<string | number> {
  const sorted = createSortedMap(input, (x, y) => x[1] - y[1]);

  return Number(sorted[0][0]) * Number(sorted[1][0]) * Number(sorted[2][0]);
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example1.txt' : 'input1.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
