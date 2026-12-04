export type Ctx = CanvasRenderingContext2D;

/** Fill a rectangle on whole pixels. */
export const px = (ctx: Ctx, x: number, y: number, w: number, h: number, c: string): void => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
