/** Canvas pixels per world pixel. High enough that the capybara art stays smooth. */
export const RENDER_SCALE = 4;

/** World dimensions in logical pixels. The canvas is scaled up with pixelated rendering. */
export const WORLD = {
  width: 480,
  height: 336,
  /** Terrain cell size. Smaller cells give a finer coastline. */
  cell: 8,
  /** Where the office district sits on the island. */
  office: { x: 80, y: 48, w: 320, h: 192 },
} as const;
