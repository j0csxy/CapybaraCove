import { WORLD } from '../config';
import { ROSTER } from '../agents/roster';
import type { HomeStore } from '../world/homes';
import { PALETTE } from '../palette';
import { CHEST, FLOWERS, PALMS, PINES, ROCKS, WEEDS } from '../world/decor';
import { zoneById, ZONES, type Rect } from '../world/zones';
import { px, type Ctx } from './draw';
import * as prop from './props';

const need = (id: string): Rect => {
  const z = zoneById(id);
  if (!z) throw new Error(`Missing zone: ${id}`);
  return z.rect;
};

/** Everything that never moves. Paint once on top of the terrain. */
export function paintScenery(ctx: Ctx): void {
  PINES.forEach(([x, y]) => prop.pine(ctx, x, y));
  ROCKS.forEach(([x, y]) => prop.rock(ctx, x, y));
  FLOWERS.forEach(([x, y, c]) => prop.flower(ctx, x, y, c));
  PALMS.forEach(([x, y]) => prop.palm(ctx, x, y));
  WEEDS.forEach(([x, y]) => prop.weed(ctx, x, y));
  prop.chest(ctx, CHEST[0], CHEST[1]);

  prop.spring(ctx, need('hot-spring'));
  prop.campfireLogs(ctx, need('campfire'));
  prop.dock(ctx, need('dock'));
  prop.tent(ctx, need('tent-michael'));
  for (const z of ZONES) {
    if (z.kind === 'desk' && z.id !== 'tent-michael') prop.stiltDesk(ctx, z.rect);
  }

  // Map title, in the open water above the island.
  ctx.fillStyle = '#1f5f51';
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.shadowColor = '#d8f8e8';
  ctx.shadowOffsetY = 1;
  ctx.fillText('Capybara Cove', WORLD.width / 2, 17);
  ctx.shadowColor = 'transparent';
  ctx.shadowOffsetY = 0;
}

/** Home lots change as agents build and finish work, so they are drawn every frame, not painted once. */
export function paintHomes(
  ctx: Ctx,
  homes: HomeStore,
  now: number,
  state: { frame: number; hover: string | undefined; indoors: (id: string) => boolean },
): void {
  for (const z of ZONES) {
    if (z.kind !== 'home' || !z.owner) continue;
    const owner = ROSTER.find((a) => a.id === z.owner);
    if (!owner) continue;
    const p = homes.progress(owner.id, now);
    if (p === 0) {
      prop.emptyLot(ctx, z.rect, owner.name, state.hover === owner.id);
    } else {
      prop.cottage(ctx, z.rect, {
        color: owner.color,
        lit: state.indoors(owner.id),
        decor: homes.unlocked(owner.id).map((d) => d.id),
        progress: p,
        t: state.frame,
      });
    }
  }
}

/** Things that move at the camp: fire and steam. */
export function paintAnimated(ctx: Ctx, t: number): void {
  const fire = need('campfire');
  const k = (t >> 3) % 3;
  const fx = fire.x + 14;
  px(ctx, fx, fire.y + 8, 16, 3, PALETTE.wood.dark);
  px(ctx, fx + 4, fire.y + 2 - k, 8, 8 + k, '#e8782c');
  px(ctx, fx + 6, fire.y - 1 - k, 4, 8 + k, '#f2c230');
  px(ctx, fx + 7, fire.y + 3, 2, 4, '#fff3b0');

  const sp = need('hot-spring');
  for (let i = 0; i < 3; i++) {
    const p = ((t / 2 + i * 30) % 90) / 90;
    ctx.globalAlpha = 0.55 * (1 - p);
    px(ctx, sp.x + 8 + i * 14 + Math.sin(p * 6 + i) * 3, sp.y + 6 - p * 18, 3, 3, '#fff');
  }
  ctx.globalAlpha = 1;
  px(ctx, sp.x + 34, sp.y + 4, 3, 3, '#ffcf40');
  px(ctx, sp.x + 35, sp.y + 3, 1, 1, '#3b8a3a');
}

/** Water-level details, drawn before the capybaras. */
export function paintWater(ctx: Ctx, t: number): void {
  const d = need('dock');
  const bob = Math.sin(t / 30) > 0 ? 0 : 1;
  const bx = d.x + 20;
  const by = d.y + 20;
  px(ctx, bx, by + bob, 22, 5, PALETTE.wood.dark);
  px(ctx, bx + 2, by - 2 + bob, 18, 3, PALETTE.wood.mid);
  px(ctx, bx + 10, by - 14 + bob, 2, 12, '#7a4f2a');
  px(ctx, bx + 12, by - 13 + bob, 9, 9, '#fffaf0');
  px(ctx, bx + 12, by - 13 + bob, 9, 1, '#e0607e');

  [0, 150].forEach((o, i) => {
    const x = 60 + ((t * 0.35 + o) % 360);
    const y = 327 + Math.sin(t / 18 + i * 2) * 1.5;
    px(ctx, x, y, 2, 5, '#33506a');
    px(ctx, x + 2, y + 2, 3, 3, '#33506a');
    px(ctx, x - 3, y + 5, 10, 1, 'rgba(255,255,255,.6)');
  });
}
