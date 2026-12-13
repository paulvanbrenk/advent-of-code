// Advent of Code 2026 - Day 4
import { readFile } from 'fs/promises';
import { join } from 'path';
import { lines, mapLines } from '../utils/input';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

function match(input: string[], target: string[]) {
  const template = [...input];
  for (let i = 0; i < target.length; i++) {
    const p = i % template.length;
    if (template[p] == '?') {
      if (target[i] != '?') {
        template[p] = target[i];
      }
      // '?' is wildcard
      continue;
    }

    if (target[i] != '?' && template[p] != target[i]) {
      return false;
    }
  }

  return true;
}

async function solvePart1(input: string): Promise<string | number> {
  // Parse input - examples:
  const inputLines = mapLines(input, (l) => l.split(''));

  const instructions: number[] = [];

  for (let l of inputLines) {
    // short circuit only '?'
    if (!l.some((c) => c != '?')) {
      instructions.push(1);
      continue;
    }

    for (let i = 1; i <= l.length; i++) {
      const template = l.toSpliced(i);
      if (match(template, l)) {
        instructions.push(template.length);
        break;
      }
    }
  }

  return instructions.reduce((p, c) => p + c);
}

async function solvePart2(input: string): Promise<string | number> {
  // Parse input - examples:
  const l = lines(input).join('').split('');

  const instructions: number[] = [];
  const template: string[] = [];

  for (let i = 0; i < l.length; i++) {
    template.push(l[i]);
    console.log({ t: template.join('') });
    if (match(template, l)) {
      // console.log({ l: l.join(''), t: template.join('') });
      instructions.push(template.length);
      break;
    }
  }

  return instructions.reduce((p, c) => p + c);
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example4.txt' : 'input4.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
