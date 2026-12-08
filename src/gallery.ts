/** Dev-only sprite sheet: open /sprites.html while `npm run dev` is running. */
import { RENDER_SCALE } from './config';
import { PALETTE } from './palette';
import type { Facing, Mood, Pose } from './render/animation';
import { ACCESSORIES, type Accessory } from './render/accessoryAtlas';
import { drawCapybara } from './render/capybara';

const CELL_W = 48;
const CELL_H = 50;
const LABEL_W = 44;
const FACINGS: Facing[] = ['down', 'left', 'right', 'up'];
const MOODS: Mood[] = ['happy', 'sad', 'sleepy', 'surprised', 'thinking', 'celebrating'];

type Cell = { wear?: Accessory; label: string; pose: Pose; facing: Facing; frame: number; mood: Mood; moving: boolean };
const cell = (label: string, over: Partial<Cell> = {}): Cell => ({ label, pose: 'idle', facing: 'down', frame: 0, mood: 'neutral', moving: false, ...over });
const cycle = (pose: Pose, facing: Facing): Cell[] => [0, 1, 2, 3].map((n) => cell(`${n + 1}`, { pose, facing, frame: n, moving: true }));

const rows: Array<[string, Cell[]]> = [
  ['idle', FACINGS.map((f) => cell(f, { facing: f }))],
  ['walk right', cycle('walk', 'right')],
  ['walk left', cycle('walk', 'left')],
  ['walk up', cycle('walk', 'up')],
  ['carry', [...cycle('carry', 'right'), cell('standing', { pose: 'carry' }), cell('up', { pose: 'carry', facing: 'up', moving: true })]],
  ['working', [cell('working', { pose: 'work' })]],
  ['moods', MOODS.map((m) => cell(m, { mood: m }))],
  ['wearing', ACCESSORIES.map((a) => cell(a, { wear: a }))],
  ['walking', ACCESSORIES.map((a) => cell(a, { wear: a, pose: 'walk', facing: 'right', frame: 1, moving: true }))],
  ['from behind', ACCESSORIES.map((a) => cell(a, { wear: a, facing: 'up' }))],
  ['carrying', ACCESSORIES.map((a) => cell(a, { wear: a, pose: 'carry', facing: 'right', frame: 2, moving: true }))],
];

const canvas = document.getElementById('sheet') as HTMLCanvasElement;
const width = LABEL_W + CELL_W * 6;
const height = CELL_H * rows.length;
canvas.width = width * RENDER_SCALE;
canvas.height = height * RENDER_SCALE;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
ctx.scale(RENDER_SCALE, RENDER_SCALE);

function paint(): void {
  ctx.fillStyle = PALETTE.grass[0];
  ctx.fillRect(0, 0, width, height);
  rows.forEach(([name, cells], r) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(name, 3, r * CELL_H + 28);
    cells.forEach((c, i) => {
      const x = LABEL_W + i * CELL_W + CELL_W / 2;
      drawCapybara(ctx, { x, y: r * CELL_H + 40, anim: c, color: '#e0607e', accessory: c.wear });
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(c.label, x, r * CELL_H + 48);
    });
  });
  // Repaint so the sprites appear once the atlas has loaded.
  requestAnimationFrame(paint);
}
paint();
