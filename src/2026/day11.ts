// Advent of Code 2026 - Day 11
import { readFile } from 'fs/promises';
import { join } from 'path';
import { lines, charGrid } from '../utils/input';

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), 'utf-8')).trim();
}

// acc = acc + X  -> { op: 'add', x }
// acc = X - acc  -> { op: 'sub', x }
type Instr = {
  op: 'add' | 'sub';
  x: bigint;
  cond?: { cmp: '<' | '>'; y: bigint };
};

const INSTR_RE =
  /^acc = (?:acc \+ (-?\d+)|(-?\d+) - acc)(?: if acc ([<>]) (-?\d+))?$/;

function parse(input: string): Instr[] {
  return lines(input).map((line) => {
    const m = line.trim().match(INSTR_RE);
    if (!m) throw new Error(`Bad instruction: ${line}`);
    const [, addX, subX, cmp, y] = m;
    const op: Instr['op'] = addX !== undefined ? 'add' : 'sub';
    const x = BigInt(addX ?? subX);
    const cond: Instr['cond'] = cmp
      ? { cmp: cmp as '<' | '>', y: BigInt(y) }
      : undefined;
    return { op, x, cond };
  });
}

async function solvePart1(input: string): Promise<string | number> {
  const program = parse(input);

  let result = program.reduce((c, s) => {
    const { op, x, cond } = s;
    if (cond != null) {
      switch (cond.cmp) {
        case '<':
          if (c >= cond.y) {
            return c;
          }
          break;
        case '>':
          if (c <= cond.y) {
            return c;
          }
          break;
      }
    }
    switch (op) {
      case 'add':
        c += x;
        return c;
      case 'sub':
        c = x - c;
        return c;
    }
  }, 2026n);

  // TODO: Implement Part 1
  return result.toString();
}

// Piecewise-constant count function: `n` locations currently have acc = v,
// for every v in [lo, hi]. Kept sorted, non-overlapping, n > 0.
type Piece = { lo: bigint; hi: bigint; n: bigint };

// Sum overlapping pieces into a sorted, non-overlapping list (sweep line).
function normalize(pieces: Piece[]): Piece[] {
  const delta = new Map<bigint, bigint>();
  for (const { lo, hi, n } of pieces) {
    delta.set(lo, (delta.get(lo) ?? 0n) + n);
    delta.set(hi + 1n, (delta.get(hi + 1n) ?? 0n) - n);
  }
  const keys = [...delta.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const out: Piece[] = [];
  let n = 0n;
  for (let i = 0; i < keys.length - 1; i++) {
    n += delta.get(keys[i])!;
    if (n === 0n) continue;
    const lo = keys[i];
    const hi = keys[i + 1] - 1n;
    const last = out[out.length - 1];
    if (last && last.n === n && last.hi + 1n === lo) last.hi = hi;
    else out.push({ lo, hi, n });
  }
  return out;
}

function step(pieces: Piece[], { op, x, cond }: Instr): Piece[] {
  const apply = ({ lo, hi, n }: Piece): Piece =>
    op === 'add'
      ? { lo: lo + x, hi: hi + x, n }
      : { lo: x - hi, hi: x - lo, n }; // reflection flips the interval

  const next: Piece[] = [];
  for (const p of pieces) {
    if (!cond) {
      next.push(apply(p));
      continue;
    }
    const { lo, hi, n } = p;
    // Split at y; strict comparisons, evaluated on acc *before* the instruction.
    const [run, skip]: Piece[] =
      cond.cmp === '<'
        ? [
            { lo, hi: hi < cond.y - 1n ? hi : cond.y - 1n, n },
            { lo: lo > cond.y ? lo : cond.y, hi, n },
          ]
        : [
            { lo: lo > cond.y + 1n ? lo : cond.y + 1n, hi, n },
            { lo, hi: hi < cond.y ? hi : cond.y, n },
          ];
    if (run.lo <= run.hi) next.push(apply(run));
    if (skip.lo <= skip.hi) next.push(skip);
  }
  return normalize(next);
}

async function solvePart2(input: string): Promise<string | number> {
  const program = parse(input);
  const target = 2026n;

  // Any solution satisfies |loc| <= target + sum|x| (|offset| grows by at most
  // |x| per instruction), so starting with [-B, B] misses nothing.
  const abs = (v: bigint) => (v < 0n ? -v : v);
  const B = program.reduce((s, { x }) => s + abs(x), abs(target));

  const final = program.reduce(step, [{ lo: -B, hi: B, n: 1n }]);
  const hit = final.find(({ lo, hi }) => lo <= target && target <= hi);
  return (hit?.n ?? 0n).toString();
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes('--part2') ? 2 : 1;
  const useExample = args.includes('--example');

  const inputFile = useExample ? 'example11.txt' : 'input11.txt';
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log('Part 1:', await solvePart1(input));
  } else {
    console.log('Part 2:', await solvePart2(input));
  }
}

main();
