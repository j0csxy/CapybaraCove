import { WORLD } from '../src/config';
import { Cell, generateIsland } from '../src/world/island';
import { ZONES, findOverlaps } from '../src/world/zones';

const island = generateIsland();
const landShare = (r: { x: number; y: number; w: number; h: number }): number => {
  const g = WORLD.cell;
  let land = 0;
  let total = 0;
  for (let y = r.y; y < r.y + r.h; y += g / 2) {
    for (let x = r.x; x < r.x + r.w; x += g / 2) {
      const c = Math.min(island.cols - 1, Math.floor(x / g));
      const row = Math.min(island.rows - 1, Math.floor(y / g));
      total++;
      if (island.cells[row * island.cols + c] >= Cell.Sand) land++;
    }
  }
  return land / total;
};

const overlaps = findOverlaps();
const outside = ZONES.filter((z) => z.rect.x < 0 || z.rect.y < 0 || z.rect.x + z.rect.w > WORLD.width || z.rect.y + z.rect.h > WORLD.height);
// The dock is meant to reach into the water.
const wet = ZONES.filter((z) => z.kind !== 'dock' && landShare(z.rect) < 0.9);

for (const [a, b] of overlaps) console.error(`overlap: ${a} <-> ${b}`);
for (const z of outside) console.error(`outside world: ${z.id}`);
for (const z of wet) console.error(`not on land: ${z.id} (${Math.round(landShare(z.rect) * 100)}% land)`);
if (overlaps.length || outside.length || wet.length) process.exit(1);
console.log(`${ZONES.length} zones OK (${ZONES.filter((z) => z.status === 'planned').length} planned)`);
