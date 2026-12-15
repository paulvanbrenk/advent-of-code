// Advent of Code 2026 - Day 8
import { readFile } from 'fs/promises';
import { join } from 'path';
import { lines } from '../utils/input';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

async function solvePart1(input: string): Promise<string | number> {
  // Parse input - examples:
  const inputLines = lines(input).map((l) => l.split(': ')[1]);

  console.log(input);

  const [seed, startStr, lengthStr] = inputLines;
  const start = Number(startStr);
  const length = Number(lengthStr);

  console.log({ startStr, lengthStr });

  let source = seed;
  let s = 0;
  while (source.length < start + length) {
    const chars = source.substring(s, 2 * s + 1);
    s++;
    source = source + chars.split('').toReversed().join('');
  }

  return source.substring(start - 1, start + length - 1);
}

async function solvePart2(input: string): Promise<string | number> {
  const [seed, startStr, lengthStr] = lines(input).map((l) => l.split(': ')[1]);
  const start = Number(startStr) + 100000000000000;
  const length = Number(lengthStr);
  const L = seed.length;

  // Step s appends reverse(source[s..2s]) as a block starting at L + s(s+1)/2.
  // Trace a position back through the blocks until it lands in the seed.
  const charAt = (p: number): string => {
    while (p >= L) {
      let s = Math.floor((Math.sqrt(8 * (p - L) + 1) - 1) / 2);
      while (L + ((s + 1) * (s + 2)) / 2 <= p) s++;
      while (L + (s * (s + 1)) / 2 > p) s--;
      p = 2 * s - (p - (L + (s * (s + 1)) / 2));
    }
    return seed[p];
  };

  let result = '';
  for (let i = 0; i < length; i++) {
    result += charAt(start - 1 + i);
  }
  return result;
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example8.txt' : 'input8.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
