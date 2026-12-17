import { DIRS_4 } from './input';
import { Point2D } from './math';

/**
 * Breadth-first search over an arbitrary graph from one or more start nodes.
 * @param starts - Start nodes (all at distance 0)
 * @param neighbors - Returns the nodes reachable in one step from a node
 * @param key - Maps a node to a Map/Set key (default: the node itself;
 *   pass one for array-like nodes, e.g. `(p) => `${p}``)
 * @returns dist - Distance to every reached node, keyed by `key(node)`
 * @returns order - Reached nodes in visit order (starts first)
 */
export function bfs<T, K = T>(
  starts: Iterable<T>,
  neighbors: (node: T) => Iterable<T>,
  key: (node: T) => K = (node) => node as unknown as K,
): { dist: Map<K, number>; order: T[] } {
  const dist = new Map<K, number>();
  const order: T[] = [];
  for (const s of starts) {
    const k = key(s);
    if (dist.has(k)) continue;
    dist.set(k, 0);
    order.push(s);
  }
  for (let i = 0; i < order.length; i++) {
    const node = order[i];
    const d = dist.get(key(node))!;
    for (const next of neighbors(node)) {
      const k = key(next);
      if (dist.has(k)) continue;
      dist.set(k, d + 1);
      order.push(next);
    }
  }
  return { dist, order };
}

/**
 * Breadth-first search on a grid with 4-way moves, from one or more start cells.
 * Start cells are always visited; other cells only if `passable` says so.
 * @returns dist - Distance grid, Infinity where unreachable
 * @returns order - Reached cells as [row, col] in visit order (starts first)
 */
export function gridBfs<T>(
  grid: T[][],
  starts: Iterable<Point2D>,
  passable: (cell: T, row: number, col: number) => boolean,
): { dist: number[][]; order: Point2D[] } {
  const dist = grid.map((row) => row.map(() => Infinity));
  const order: Point2D[] = [];
  for (const [r, c] of starts) {
    if (dist[r][c] === 0) continue;
    dist[r][c] = 0;
    order.push([r, c]);
  }
  for (let i = 0; i < order.length; i++) {
    const [r, c] = order[i];
    for (const [dr, dc] of DIRS_4) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= grid.length || nc < 0 || nc >= grid[nr].length) {
        continue;
      }
      if (dist[nr][nc] !== Infinity || !passable(grid[nr][nc], nr, nc)) {
        continue;
      }
      dist[nr][nc] = dist[r][c] + 1;
      order.push([nr, nc]);
    }
  }
  return { dist, order };
}
