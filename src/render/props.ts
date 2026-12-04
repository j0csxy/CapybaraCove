import { PALETTE } from '../palette';
import type { Rect } from '../world/zones';
import { px, type Ctx } from './draw';

const W = PALETTE.wood;
const ROOF = '#5b3a1f';

export function pine(ctx: Ctx, x: number, y: number): void {
  px(ctx, x + 3, y + 12, 3, 4, '#7a4f2a');
  ([[0, 8, 9], [1, 4, 7], [2, 0, 5]] as const).forEach(([i, o, w]) => px(ctx, x + 4 - (w >> 1), y + o, w, 5, i % 2 ? '#3f9a52' : '#52b061'));
}

export function rock(ctx: Ctx, x: number, y: number): void {
  px(ctx, x, y + 2, 9, 5, '#8d7fb0');
  px(ctx, x + 1, y, 6, 4, '#b4a6d6');
  px(ctx, x + 2, y + 1, 2, 1, '#d6cdee');
}

export function flower(ctx: Ctx, x: number, y: number, c: string): void {
  px(ctx, x, y, 2, 2, c);
  px(ctx, x + 1, y + 2, 1, 2, '#3b8a3a');
}

export function palm(ctx: Ctx, x: number, y: number): void {
  px(ctx, x + 3, y + 4, 2, 9, '#a0703c');
  px(ctx, x - 2, y + 1, 12, 3, '#3fa05a');
  px(ctx, x + 1, y - 2, 6, 3, '#5cc46e');
  px(ctx, x - 1, y + 3, 3, 2, '#3fa05a');
  px(ctx, x + 6, y + 3, 3, 2, '#3fa05a');
}

export function weed(ctx: Ctx, x: number, y: number): void {
  px(ctx, x, y + 4, 10, 3, '#c4eed3');
  px(ctx, x + 1, y, 2, 5, '#78c850');
  px(ctx, x + 4, y - 2, 2, 7, '#a6e060');
  px(ctx, x + 7, y + 1, 2, 4, '#78c850');
}

export function chest(ctx: Ctx, x: number, y: number): void {
  px(ctx, x, y, 14, 10, '#7a4f2a');
  px(ctx, x, y, 14, 4, W.mid);
  px(ctx, x + 6, y + 3, 2, 3, '#f2c230');
}

/** A desk on stilts under a little roof, with a glowing screen. */
export function stiltDesk(ctx: Ctx, r: Rect): void {
  const { x, y } = r;
  px(ctx, x - 1, y + 20, 28, 2, 'rgba(80,60,30,.25)');
  px(ctx, x + 1, y + 12, 3, 8, W.dark);
  px(ctx, x + 22, y + 12, 3, 8, W.dark);
  px(ctx, x + 4, y + 17, 18, 1, '#8c5e34');
  px(ctx, x, y + 2, 26, 11, W.dark);
  px(ctx, x + 1, y + 3, 24, 8, W.light);
  px(ctx, x + 1, y + 7, 24, 1, W.mid);
  px(ctx, x, y - 10, 2, 12, W.dark);
  px(ctx, x + 24, y - 10, 2, 12, W.dark);
  px(ctx, x + 8, y - 5, 10, 7, '#2d2b35');
  px(ctx, x + 9, y - 4, 8, 5, '#5fd08a');
  px(ctx, x - 2, y - 13, 30, 4, ROOF);
  px(ctx, x - 2, y - 13, 30, 1, W.mid);
}

/** The orchestrator's tent, with a pink flag. */
export function tent(ctx: Ctx, r: Rect): void {
  const { x, y } = r;
  px(ctx, x, y, 48, 36, W.mid);
  px(ctx, x + 4, y - 4, 40, 6, W.light);
  px(ctx, x + 12, y + 14, 24, 22, '#5b3d22');
  px(ctx, x + 16, y + 18, 16, 18, '#2b1c10');
  px(ctx, x + 18, y - 12, 2, 10, W.dark);
  px(ctx, x + 20, y - 12, 8, 5, '#e0607e');
}

/** An empty home lot: staked dirt, a blueprint of the future house and a name sign. */
export function lot(ctx: Ctx, r: Rect, label: string): void {
  const { x, y } = r;
  px(ctx, x, y, 32, 22, '#b88c58');
  px(ctx, x + 1, y + 1, 30, 20, '#d8b57c');
  for (const [p, q] of [[0, 0], [30, 0], [0, 20], [30, 20]]) px(ctx, x + p - 1, y + q - 1, 3, 3, W.dark);
  const line = 'rgba(255,255,255,.6)';
  for (let k = 0; k < 10; k++) { px(ctx, x + 6 + k, y + 9 - (k >> 1), 1, 1, line); px(ctx, x + 25 - k, y + 9 - (k >> 1), 1, 1, line); }
  for (let k = 0; k < 9; k += 3) { px(ctx, x + 6, y + 10 + k, 1, 2, line); px(ctx, x + 25, y + 10 + k, 1, 2, line); }
  for (let k = 0; k < 20; k += 4) px(ctx, x + 6 + k, y + 19, 2, 1, line);
  px(ctx, x + 3, y + 22, 26, 8, W.dark);
  px(ctx, x + 4, y + 23, 24, 6, '#7a4f2a');
  ctx.fillStyle = '#fff6d8';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 16, y + 28.5);
}

export function dock(ctx: Ctx, r: Rect): void {
  const { x, y } = r;
  px(ctx, x, y, 44, 12, W.dark);
  px(ctx, x, y + 1, 44, 10, '#b98a54');
  for (let k = 0; k < 44; k += 6) px(ctx, x + k, y + 1, 1, 10, '#8c5e34');
  for (const [p, q] of [[4, -2], [4, 10], [34, -2], [34, 10]]) px(ctx, x + p, y + q, 3, 3, '#4a3320');
}

/** Lavender-rimmed hot spring. */
export function spring(ctx: Ctx, r: Rect): void {
  const { x, y } = r;
  px(ctx, x, y, 52, 32, '#b4a6d6');
  px(ctx, x + 2, y + 2, 48, 28, '#8d7fb0');
  px(ctx, x + 4, y + 4, 44, 24, '#6fc9bb');
  px(ctx, x + 8, y + 8, 12, 2, '#a4eadf');
  px(ctx, x + 30, y + 20, 10, 2, '#a4eadf');
}

export function campfireLogs(ctx: Ctx, r: Rect): void {
  px(ctx, r.x, r.y + 10, 36, 4, '#4a3320');
}
