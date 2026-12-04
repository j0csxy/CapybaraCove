import { WORLD } from '../config';
import { PALETTE } from '../palette';

export const Cell = { Deep: 0, Shallow: 1, Sand: 2, Grass: 3 } as const;

/** Small corner islets: [centreX, centreY, radius]. */
const ISLETS: ReadonlyArray<readonly [number, number, number]> = [
  [32, 32, 20],
  [448, 30, 18],
  [30, 306, 20],
  [452, 308, 16],
];

export interface Island {
  cols: number;
  rows: number;
  cells: Uint8Array;
  /** Shallow-water cells touching land, used for animated foam. */
  coast: Array<[number, number]>;
}

/** Signed "distance" field: below 1 is land. A superellipse with noise, merged with the islets. */
function field(col: number, row: number): number {
  const g = WORLD.cell;
  const x = col * g + g / 2;
  const y = row * g + g / 2;
  const dx = (x - WORLD.width / 2) / 212;
  const dy = (y - WORLD.height / 2) / 146;
  let s = dx ** 4 + dy ** 4 + Math.sin(x / 9.4 + y / 17.8) * 0.09 + Math.cos(x / 26 - y / 12.3) * 0.08 + Math.sin(x / 5.1 - y / 7.3) * 0.025;
  for (const [cx, cy, r] of ISLETS) {
    s = Math.min(s, ((x - cx) ** 2 + (y - cy) ** 2 * 1.2) / (r * r) + 0.5 + Math.sin(x / 6 + y / 5) * 0.05);
  }
  return s;
}

const classify = (s: number): number => (s > 1.5 ? Cell.Deep : s > 1 ? Cell.Shallow : s > 0.78 ? Cell.Sand : Cell.Grass);

export function generateIsland(): Island {
  const cols = WORLD.width / WORLD.cell;
  const rows = WORLD.height / WORLD.cell;
  const cells = new Uint8Array(cols * rows);
  const coast: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const s = field(c, r);
      const kind = classify(s);
      cells[r * cols + c] = kind;
      const touchesLand = field(c - 1, r) <= 1 || field(c + 1, r) <= 1 || field(c, r - 1) <= 1 || field(c, r + 1) <= 1;
      if (kind === Cell.Shallow && touchesLand) coast.push([c * WORLD.cell, r * WORLD.cell]);
    }
  }
  return { cols, rows, cells, coast };
}

function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Paint the static terrain once into an offscreen canvas. */
export function paintIsland(ctx: CanvasRenderingContext2D, island: Island, seed = 11): void {
  const g = WORLD.cell;
  const rand = rng(seed);
  for (let r = 0; r < island.rows; r++) {
    for (let c = 0; c < island.cols; c++) {
      const kind = island.cells[r * island.cols + c];
      const alt = ((c >> 1) + (r >> 1)) & 1;
      ctx.fillStyle =
        kind === Cell.Deep ? PALETTE.waterDeep[alt] : kind === Cell.Shallow ? PALETTE.waterShallow[alt] : kind === Cell.Sand ? PALETTE.sand : PALETTE.grass[alt];
      ctx.fillRect(c * g, r * g, g, g);
      const fx = c * g + Math.floor(rand() * 6);
      const fy = r * g + Math.floor(rand() * 6);
      if (kind <= Cell.Shallow) { ctx.fillStyle = PALETTE.waterFleck; ctx.fillRect(fx, fy, 3, 1); }
      else if (kind === Cell.Sand) { ctx.fillStyle = PALETTE.sandFleck; ctx.fillRect(fx, fy, 2, 1); }
      else { ctx.fillStyle = PALETTE.grassFleck; ctx.fillRect(fx, fy, 1, 2); }
    }
  }
}

/** Animated glints along the shoreline. */
export function paintFoam(ctx: CanvasRenderingContext2D, island: Island, t: number): void {
  ctx.fillStyle = PALETTE.foam;
  for (const [x, y] of island.coast) {
    const phase = ((t >> 4) + ((x + y) >> 4)) & 1;
    const o = (x * 7 + y * 3) % 9;
    ctx.fillRect(x + 2 + o + phase * 4, y + 4 + phase * 5, 5, 1);
  }
}

/** Terrain kind at a world pixel, or Deep outside the map. */
export function kindAt(island: Island, x: number, y: number): number {
  const c = Math.floor(x / WORLD.cell);
  const r = Math.floor(y / WORLD.cell);
  if (c < 0 || r < 0 || c >= island.cols || r >= island.rows) return Cell.Deep;
  return island.cells[r * island.cols + c];
}
