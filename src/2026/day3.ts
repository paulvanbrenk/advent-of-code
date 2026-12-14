// Advent of Code 2026 - Day 3
import { readFile } from "fs/promises";
import { join } from "path";
import { charGrid, printGrid } from "../utils/input";

async function readInput(filename: string): Promise<string> {
  // Note: tsx provides __dirname even in ES modules
  return (await readFile(join(__dirname, filename), "utf-8")).trim();
}

function checkCorners(
  topLeft: [number, number],
  offset: [number, number],
  grid: string[][],
) {
  const [dx, dy] = offset;

  const corners = [
    [dx, dy],
    [dy, -1 * dx],
    [-1 * dx, -1 * dy],
  ]; // only need to check 3 corners

  let start = topLeft;
  for (let [dx, dy] of corners) {
    const next_x = start[0] + dx;
    const next_y = start[1] + dy;
    start = [next_x, next_y];
    if (grid[next_x]?.[next_y] !== "#") {
      return false;
    }
  }

  return true;
}

function findTrees(grid: string[][]) {
  const trees: number[][] = [];

  // find # in each row
  for (let row of grid) {
    const tmp = row.reduce((p, c, i) => {
      if (c === "#") {
        return p.concat(i);
      }
      return p;
    }, [] as number[]);
    trees.push(tmp);
  }

  return trees;
}

async function solvePart1(input: string): Promise<string | number> {
  const grid = charGrid(input);

  const trees = findTrees(grid);

  let result = 0;

  for (let x = 0; x < trees.length; x++) {
    for (let y = 0; y < (trees[x]?.length ?? 0); y++) {
      let p1 = trees[x][y];
      for (let p = y + 1; p < (trees[x]?.length ?? 0); p++) {
        const next = trees[x][p];
        const offset = next - p1;
        if (checkCorners([x, p1], [0, offset], grid)) {
          result += 1;
        }
      }
    }
  }
  return result;
}

async function solvePart2(input: string): Promise<string | number> {
  const grid = charGrid(input);

  const trees = findTrees(grid);

  let result = 0;

  for (let x = 0; x < trees.length; x++) {
    for (let y = 0; y < (trees[x]?.length ?? 0); y++) {
      let tl = trees[x][y];
      for (let p1 = x; p1 < trees.length; p1++) {
        for (let p = 0; p < trees[p1].length; p++) {
          const dRow = p1 - x;
          const dCol = trees[p1][p] - tl;
          if (dCol <= 0) continue; // counts each square once
          if (checkCorners([x, tl], [dRow, dCol], grid)) {
            result += 1;
          }
        }
      }
    }
  }
  return result;
}

async function main() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const part = args.includes("--part2") ? 2 : 1;
  const useExample = args.includes("--example");

  const inputFile = useExample ? "example3.txt" : "input3.txt";
  const input = await readInput(inputFile);

  if (part === 1) {
    console.log("Part 1:", await solvePart1(input));
  } else {
    console.log("Part 2:", await solvePart2(input));
  }
}

main();
