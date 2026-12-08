/** Draws capybaras from the sprite atlas. Which picture to show is decided by animation.ts. */
import { RENDER_SCALE } from '../config';
import { PALETTE } from '../palette';
import type { AnimFrame } from './animation';
import { ACCESSORIES, ACCESSORY_ROWS, type Accessory } from './accessoryAtlas';
import { ATLAS, FRAMES, type FrameName } from './capybaraAtlas';
import type { Ctx } from './draw';

export interface CapyDraw {
  x: number;
  y: number;
  anim: Pick<AnimFrame, 'pose' | 'facing' | 'frame' | 'mood' | 'moving'>;
  color: string;
  accessory?: Accessory;
  name?: string;
  crown?: boolean;
}

const atlas = new Image();
atlas.src = new URL('../../assets/characters/capybara.png', import.meta.url).href;
const accessories = new Image();
accessories.src = new URL('../../assets/characters/accessories.png', import.meta.url).href;

interface Picture { frame: FrameName; mirror: boolean; lift: number; tilt: number }

export function pictureFor(anim: CapyDraw['anim']): Picture {
  const { pose, facing, frame, mood, moving } = anim;
  const mirror = facing === 'left';
  const still = (name: FrameName, flip = false): Picture => ({ frame: name, mirror: flip, lift: 0, tilt: 0 });
  const step = `${frame}` as '0' | '1' | '2' | '3';

  if (moving && facing === 'up') {
    // The sheet has no back-view walk cycle, so the back view bounces and rocks with each step.
    const odd = frame % 2;
    return { frame: pose === 'carry' ? 'carryBack' : 'back', mirror: false, lift: odd, tilt: odd ? (frame === 1 ? 0.05 : -0.05) : 0 };
  }
  if (pose === 'carry') return moving ? still(`carry${step}`, mirror) : still('carrying', mirror);
  if (pose === 'walk') return still(`walk${step}`, mirror);
  // Expression art is never mirrored, so marks like "?" and "zz" read correctly.
  if (mood !== 'neutral') return still(mood);
  if (pose === 'work') return still('working');
  return facing === 'up' ? still('back') : still('idle', mirror);
}

function sprite(ctx: Ctx, name: FrameName, x: number, y: number, mirror: boolean, tilt: number, wear?: Accessory): void {
  if (!atlas.complete || !atlas.naturalWidth) return;
  const i = FRAMES.indexOf(name);
  const k = 1 / RENDER_SCALE;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Snap to canvas pixels so standing capybaras stay sharp.
  ctx.translate(Math.round(x * RENDER_SCALE) * k, Math.round(y * RENDER_SCALE) * k);
  if (mirror) ctx.scale(-1, 1);
  if (tilt) ctx.rotate(tilt);
  const sx = (i % ATLAS.cols) * ATLAS.cellW;
  const sy = Math.floor(i / ATLAS.cols) * ATLAS.cellH;
  const put = (img: HTMLImageElement, top: number): void =>
    ctx.drawImage(img, sx, top + sy, ATLAS.cellW, ATLAS.cellH, -ATLAS.anchorX * k, -ATLAS.anchorY * k, ATLAS.cellW * k, ATLAS.cellH * k);
  put(atlas, 0);
  // The accessory has the same layout as the body, so it follows every pose, mirror and tilt.
  if (wear && accessories.complete && accessories.naturalWidth) put(accessories, ACCESSORIES.indexOf(wear) * ACCESSORY_ROWS * ATLAS.cellH);
  ctx.restore();
}

function nameTag(ctx: Ctx, d: CapyDraw): void {
  if (!d.name) return;
  const label = d.crown ? `♛ ${d.name}` : d.name;
  ctx.font = 'bold 5px "Trebuchet MS", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(label).width + 5;
  ctx.fillStyle = 'rgba(255,250,240,.92)';
  ctx.fillRect(d.x - w / 2, d.y + 3, w, 7);
  ctx.fillStyle = d.color;
  ctx.fillRect(d.x - w / 2, d.y + 9, w, 1.25);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(label, d.x, d.y + 8);
}

/** Draw one capybara with its feet at (x, y). */
export function drawCapybara(ctx: Ctx, d: CapyDraw): void {
  const p = pictureFor(d.anim);
  ctx.fillStyle = 'rgba(60,45,20,.18)';
  ctx.beginPath();
  ctx.ellipse(d.x, d.y, 11, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = d.color;
  ctx.lineWidth = 1;
  ctx.stroke();
  sprite(ctx, p.frame, d.x, d.y - p.lift, p.mirror, p.tilt, d.accessory);
  nameTag(ctx, d);
}

/** The capybara dozing in the hot spring, hidden below the waterline at `waterY`. */
export function drawSoaker(ctx: Ctx, x: number, waterY: number, accessory?: Accessory): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 24, waterY - 45, 48, 45);
  ctx.clip();
  sprite(ctx, 'sleepy', x, waterY + 11, false, 0, accessory);
  ctx.restore();
  ctx.fillStyle = 'rgba(164,234,223,.9)';
  ctx.fillRect(x - 13, waterY - 1, 26, 2);
}
