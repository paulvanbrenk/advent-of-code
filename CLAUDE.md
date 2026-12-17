# Advent of Code

Solutions in TypeScript, run with `tsx`. One file per day: `src/<year>/dayN.ts`, with `inputN.txt` / `exampleN.txt` next to it. `.txt` files and `session.cookie` are gitignored and must never be committed.

## Commands

- `npm run setup` creates the starter files for the current year (template: `scripts/create-advent-of-code-starters.ts`)
- `npm run run [day] [--example] [--part1|--part2]` runs the latest day (or the given day) of the latest year
- `npx tsx src/2026/day6.ts [--part2] [--example]` runs one day directly
- `npm run lint` formats with oxfmt
- `npx tsc --noEmit -p .` typechecks. Some old 2024 files already have errors; only look at errors in files you touched.

## Shared helpers (`src/utils/`, documented in `src/utils/README.md`)

- `input.ts`: parsing (`lines`, `groups`, `charGrid`, `extractIntegers`, …), grid helpers (`findAllInGrid`, `forEachGridNeighbor`), direction constants (`DIRS_4`, `DIRS_8`, `DIR_BITS`)
- `search.ts`: `bfs` (any graph) and `gridBfs` (4-way grid). Both take several start points.
- `math.ts`: `Point2D`/`Point3D`, Gaussian elimination, `pointInPolygon`, segment intersection
- Priority queues: use `Heap` from the `heap-js` dependency, not a hand-written heap. Its size is `heap.length` (a getter); `size()` is a method.

Reach for these before writing another BFS or heap.

## Working with me on puzzles

- **Talk first, don't edit.** When I ask an AoC question ("would X work?", "I don't know how to do this"), answer in conversation and keep code snippets in chat. Only edit a day file when I explicitly ask for code.
  - Why: on 2026 day 6 a solution file got edited without my asking, and I had to say "don't change code, just talk to me".
- **Verify shortcuts on the real input.** Before recommending a shortcut, check it in a throwaway script against my actual input. Give one approach you're confident in rather than switching between several.
  - Why: on 2026 day 6 a distance-only shortcut that was ambiguous on my input led to a wrong submission.
- **Refactors must not change answers.** Before changing a solved day, save its outputs (both parts, example and real input) and diff them afterwards.
