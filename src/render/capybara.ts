import { PALETTE } from '../palette';
import type { AgentState } from '../agents/types';

export interface CapyDraw {
  x: number;
  y: number;
  face: 1 | -1;
  pose: AgentState;
  hat: string;
  crown?: boolean;
  frame: number;
}

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string): void => {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
};

/** Draw one capybara with its feet at (x, y). */
export function drawCapybara(ctx: CanvasRenderingContext2D, d: CapyDraw): void {
  const P = PALETTE.capybara;
  const step = (d.frame >> 3) & 1;
  const sink = d.pose === 'rest' ? 2 : 0;
  const bob = d.pose === 'walk' && step ? -1 : 0;
  const leg = d.pose === 'walk' ? (step ? 1 : -1) : 0;
  const h = sink + bob;
  ctx.save();
  ctx.translate(Math.round(d.x), Math.round(d.y));
  ctx.scale(d.face, 1);
  px(ctx, -8, 0, 16, 2, 'rgba(0,0,0,.2)');
  px(ctx, -6 + leg, -3, 3, 3, P.leg);
  px(ctx, 3 - leg, -3, 3, 3, P.leg);
  px(ctx, -8, -11 + sink, 16, 9 - sink, P.outline);
  px(ctx, -7, -10 + sink, 14, 7 - sink, P.body);
  px(ctx, -6, -5, 12, 2, P.belly);
  px(ctx, 3, -13 + h, 8, 8, P.outline);
  px(ctx, 4, -12 + h, 6, 6, P.body);
  px(ctx, 8, -10 + h, 3, 4, P.leg);
  px(ctx, 10, -10 + h, 1, 1, P.eye);
  px(ctx, 4, -14 + h, 2, 2, P.leg);
  if (d.pose === 'rest') px(ctx, 6, -9 + h, 2, 1, P.eye);
  else px(ctx, 7, -10 + h, 1, 2, P.eye);
  px(ctx, 6, -7 + h, 2, 1, P.blush);
  px(ctx, 4, -15 + h, 5, 2, d.hat);
  if (d.crown) for (const k of [4, 6, 8]) px(ctx, k, -17 + h, 1, 2, d.hat);
  ctx.restore();
}
