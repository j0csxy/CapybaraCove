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

/** Darken a #rrggbb colour by a factor between 0 and 1. */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number): number => Math.round(v * k);
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

export interface CottageLook {
  /** The agent's colour, used for the roof. */
  color: string;
  /** Someone is inside, so the window glows. */
  lit: boolean;
  /** Decor ids to draw. */
  decor: readonly string[];
  /** 0 to 1: how much of the cottage is up. Below 1 it is drawn half built with a scaffold. */
  progress?: number;
  /** Animation frame, for the chimney smoke. */
  t?: number;
}

/** A small cottage on a 32 x 22 lot. Everything stays inside the lot so the lanes beside it stay clear. */
export function cottage(ctx: Ctx, r: Rect, look: CottageLook): void {
  const { x, y } = r;
  const done = look.progress === undefined || look.progress >= 1;
  ctx.save();
  if (!done) {
    // Walls and roof rise from the ground.
    const up = Math.max(0.05, look.progress ?? 0);
    ctx.beginPath();
    ctx.rect(x - 1, y + 22 - Math.round(24 * up), 34, 24);
    ctx.clip();
  }
  const roof = look.color;
  // Walls
  px(ctx, x + 3, y + 10, 26, 12, '#f1dfb4');
  px(ctx, x + 3, y + 10, 26, 1, '#d9c28c');
  px(ctx, x + 3, y + 21, 26, 1, W.dark);
  px(ctx, x + 2, y + 10, 1, 12, W.dark);
  px(ctx, x + 29, y + 10, 1, 12, W.dark);
  // Door
  px(ctx, x + 13, y + 13, 6, 9, W.dark);
  px(ctx, x + 14, y + 14, 4, 8, '#7a4f2a');
  px(ctx, x + 17, y + 18, 1, 1, '#f2c230');
  // Window
  px(ctx, x + 5, y + 13, 6, 5, W.dark);
  px(ctx, x + 6, y + 14, 4, 3, look.lit ? '#ffe27a' : '#9ed2e8');
  px(ctx, x + 8, y + 14, 1, 3, W.dark);
  // Round window on the right, kept plain
  px(ctx, x + 21, y + 13, 6, 5, W.dark);
  px(ctx, x + 22, y + 14, 4, 3, look.lit ? '#ffe27a' : '#9ed2e8');
  // Roof: three stepped rows, in the agent's colour
  px(ctx, x + 1, y + 7, 30, 4, shade(roof, 0.75));
  px(ctx, x + 4, y + 4, 24, 4, roof);
  px(ctx, x + 9, y + 1, 14, 4, roof);
  px(ctx, x + 9, y + 1, 14, 1, 'rgba(255,255,255,.35)');
  px(ctx, x + 1, y + 10, 30, 1, shade(roof, 0.5));
  // Chimney
  px(ctx, x + 22, y - 1, 4, 5, '#8a6a58');
  px(ctx, x + 22, y - 1, 4, 1, '#6a4e3e');
  ctx.restore();
  if (!done) {
    // Scaffold posts and a plank
    for (const p of [0, 30]) px(ctx, x + p, y + 4, 2, 18, W.mid);
    px(ctx, x, y + 12, 32, 1, W.mid);
    return;
  }
  // Smoke only when somebody is home.
  if (look.lit && look.t !== undefined) {
    const p = ((look.t >> 1) % 40) / 40;
    ctx.globalAlpha = 0.6 * (1 - p);
    px(ctx, x + 23 + Math.sin(p * 7) * 2, y - 4 - p * 9, 3, 3, '#fff');
    ctx.globalAlpha = 1;
  }
  decorate(ctx, r, look);
}

function decorate(ctx: Ctx, r: Rect, look: CottageLook): void {
  const { x, y } = r;
  const has = (id: string): boolean => look.decor.includes(id);
  if (has('flowerbox')) {
    px(ctx, x + 5, y + 18, 6, 2, W.mid);
    for (const [dx, c] of [[5, '#f0a0c0'], [7, '#fff'], [9, '#f2c230']] as const) px(ctx, x + dx, y + 17, 1, 1, c);
    px(ctx, x + 6, y + 17, 1, 1, '#3f9a52');
    px(ctx, x + 8, y + 17, 1, 1, '#3f9a52');
    px(ctx, x + 10, y + 17, 1, 1, '#3f9a52');
  }
  if (has('lantern')) {
    px(ctx, x + 20, y + 11, 1, 3, W.dark);
    px(ctx, x + 19, y + 14, 3, 3, look.lit ? '#ffd24a' : '#e8b84a');
    px(ctx, x + 19, y + 14, 3, 1, W.dark);
    if (look.lit) { ctx.globalAlpha = 0.18; px(ctx, x + 16, y + 11, 9, 9, '#ffd24a'); ctx.globalAlpha = 1; }
  }
  if (has('rug')) {
    px(ctx, x + 11, y + 22, 10, 2, '#e0607e');
    px(ctx, x + 12, y + 22, 8, 1, '#f4a0b8');
  }
  if (has('shrub')) {
    px(ctx, x + 28, y + 16, 4, 3, '#3f9a52');
    px(ctx, x + 29, y + 15, 2, 1, '#52b061');
    px(ctx, x + 28, y + 19, 4, 3, '#a8643a');
  }
  if (has('flag')) {
    px(ctx, x + 15, y - 5, 1, 7, W.dark);
    px(ctx, x + 16, y - 5, 6, 4, look.color);
    px(ctx, x + 16, y - 5, 6, 1, 'rgba(255,255,255,.35)');
  }
}

/** A lot waiting to be built on. `hover` brightens it and invites a click. */
export function emptyLot(ctx: Ctx, r: Rect, label: string, hover: boolean): void {
  lot(ctx, r, label);
  if (!hover) return;
  ctx.strokeStyle = '#fffbe0';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);
  ctx.strokeRect(r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(40,30,20,.85)';
  ctx.fillRect(r.x + 4, r.y + 6, 24, 9);
  ctx.fillStyle = '#fff6d8';
  ctx.font = 'bold 6px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('+ build', r.x + 16, r.y + 12.5);
}
