// Advent of Code 2026 - Day 5
import { readFile } from 'fs/promises';
import { join } from 'path';
import { mapLines } from '../utils/input';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

async function genButtonFuncs(input: string) {
  // Parse input - examples:
  const buttons = mapLines(input, (l) => l.split(' '));

  const buttonFuncs: ((input: number) => number)[] = [];
  for (let b of buttons[0]) {
    if (b.includes('bksp')) {
      const f: (input: number) => number = (i) => {
        if (i < 10) {
          return 0;
        }

        const str = i.toString();
        return Number(str.slice(0, str.length - 1));
      };
      buttonFuncs.push(f);
      continue;
    }
    if (b.includes('oct')) {
      const f: (input: number) => number = (i) => {
        return Number(i.toString(8));
      };
      buttonFuncs.push(f);
      continue;
    }
    if (b.includes('->')) {
      const f: (input: number) => number = (i) => {
        const left = b[1];
        const right = b.at(-2)!;

        return Number(i.toString().replaceAll(left, right));
      };
      buttonFuncs.push(f);
      continue;
    }
    if (b.includes('*')) {
      const f: (input: number) => number = (i) => {
        const factor = b.slice(2, b.length - 1);

        return i * Number(factor);
      };
      buttonFuncs.push(f);
      continue;
    }
    if (b.includes('/')) {
      const f: (input: number) => number = (i) => {
        const factor = b.slice(2, b.length - 1);
        return Math.floor(i / Number(factor));
      };
      buttonFuncs.push(f);
      continue;
    }
    const f: (input: number) => number = (i) => {
      const digit = Number(b.slice(1, b.length - 1));
      return i === 0 ? digit : i * 10 + digit;
    };
    buttonFuncs.push(f);
  }

  return buttonFuncs;
}

async function solvePart1(input: string): Promise<string | number> {
  const buttonFuncs = await genButtonFuncs(input);

  let result: Set<number> = new Set();
  result.add(0);

  for (let i = 0; i < 3; i++) {
    const inputs = Array.from(result.values());
    const outputs: number[] = [];
    for (let f of buttonFuncs) {
      for (let i of inputs) {
        outputs.push(f(i));
      }
    }
    result = result.union(new Set(outputs));
  }

  let sum = 0;
  result.forEach((n) => {
    sum += n;
  });

  return sum;
}

async function solvePart2(input: string): Promise<string | number> {
  const buttonFuncs = await genButtonFuncs(input);

  let result: Set<number> = new Set();
  result.add(0);

  for (let i = 0; i < 99; i++) {
    const inputs = Array.from(result.values());
    const outputs: Set<number> = new Set();
    for (let f of buttonFuncs) {
      for (let i of inputs) {
        const j = f(i);
        if (j < 10000) {
          outputs.add(j);
        }
      }
    }
    const newResult = result.union(outputs);
    if (newResult.size === result.size) {
      result = newResult;
      break;
    }
    result = newResult;
  }

  let sum = 0;
  result.forEach((n) => {
    sum += n;
  });

  return sum;
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example5.txt' : 'input5.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
