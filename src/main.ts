import { WORLD } from './config';
import { generateIsland, paintFoam, paintIsland } from './world/island';
import { ZONES, findOverlaps } from './world/zones';
import { ROSTER } from './agents/roster';
import { SimulatedAdapter, randomTask } from './agents/adapter';
import { Mailbox } from './hive/mailbox';
import { drawCapybara } from './render/capybara';
import { paintAnimated, paintScenery, paintWater } from './render/scenery';
import { PALETTE } from './palette';

const canvas = document.getElementById('floor') as HTMLCanvasElement;
canvas.width = WORLD.width;
canvas.height = WORLD.height;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
const whoEl = document.getElementById('who') as HTMLElement;
const logEl = document.getElementById('log') as HTMLElement;

const overlaps = findOverlaps();
if (overlaps.length) console.warn('Zone overlaps:', overlaps);

// Terrain is static, so paint it once.
const island = generateIsland();
const terrain = document.createElement('canvas');
terrain.width = WORLD.width;
terrain.height = WORLD.height;
const tctx = terrain.getContext('2d') as CanvasRenderingContext2D;
paintIsland(tctx, island);
paintScenery(tctx);

// Agents, their terminals and the shared mailbox.
const mailbox = new Mailbox();
const logs = new Map<string, string[]>();
const seats = new Map<string, { x: number; y: number }>();
for (const z of ZONES) if (z.seat && z.owner) seats.set(z.owner, z.seat);

let selected = 'michael';
const showLog = (): void => {
  const a = ROSTER.find((r) => r.id === selected);
  whoEl.textContent = a ? `${a.name} · ${a.role}` : '';
  logEl.textContent = (logs.get(selected) ?? []).join('\n');
  logEl.scrollTop = logEl.scrollHeight;
};
const write = (id: string, line: string): void => {
  const l = logs.get(id) ?? [];
  l.push(line);
  if (l.length > 60) l.shift();
  logs.set(id, l);
  if (id === selected) showLog();
};
for (const spec of ROSTER) {
  const adapter = new SimulatedAdapter();
  adapter.onOutput((line) => write(spec.id, line));
  adapter.start(spec);
}

// Michael hands out work now and then; each message shows up as a flying envelope.
const envelopes: Array<{ x0: number; y0: number; x1: number; y1: number; t: number }> = [];
mailbox.onSend((m) => {
  const a = seats.get(m.from);
  const b = seats.get(m.to);
  if (a && b) envelopes.push({ x0: a.x, y0: a.y - 14, x1: b.x, y1: b.y - 14, t: 0 });
  write(m.from, `-> ${m.to}: ${m.body}`);
  write(m.to, `<- ${m.from}: ${m.body}`);
  mailbox.drain(m.to);
});
setInterval(() => {
  const workers = ROSTER.filter((r) => !r.orchestrator);
  mailbox.send('michael', workers[Math.floor(Math.random() * workers.length)].id, 'assign', randomTask());
}, 5000);

// Press Z to see the zone map: built zones solid, planned zones dashed.
let showZones = false;
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'z') showZones = !showZones; });

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * WORLD.width;
  const y = ((e.clientY - r.top) / r.height) * WORLD.height;
  let best = '';
  let bestD = 20;
  for (const [id, s] of seats) {
    const d = Math.hypot(s.x - x, s.y - 8 - y);
    if (d < bestD) { bestD = d; best = id; }
  }
  if (best) { selected = best; showLog(); }
});

function drawZones(): void {
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'left';
  for (const z of ZONES) {
    if (z.parent) continue;
    ctx.setLineDash(z.status === 'planned' ? [3, 2] : []);
    ctx.strokeStyle = z.status === 'planned' ? '#7a5fb0' : PALETTE.wood.dark;
    ctx.strokeRect(z.rect.x + 0.5, z.rect.y + 0.5, z.rect.w, z.rect.h);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(z.name, z.rect.x + 2, z.rect.y - 2);
  }
  ctx.setLineDash([]);
}

let frame = 0;
function draw(): void {
  frame++;
  ctx.drawImage(terrain, 0, 0);
  paintFoam(ctx, island, frame);
  paintWater(ctx, frame);
  paintAnimated(ctx, frame);
  if (showZones) drawZones();
  for (const spec of ROSTER) {
    const s = seats.get(spec.id);
    if (!s) continue;
    drawCapybara(ctx, { x: s.x, y: s.y, face: 1, pose: 'work', hat: spec.hat, crown: spec.orchestrator, frame });
    if (spec.id === selected) {
      ctx.strokeStyle = '#f2c230';
      ctx.strokeRect(s.x - 11.5, s.y - 20.5, 23, 23);
    }
  }
  for (let i = envelopes.length - 1; i >= 0; i--) {
    const e = envelopes[i];
    e.t += 0.015;
    const t = Math.min(e.t, 1);
    const x = e.x0 + (e.x1 - e.x0) * t - 4;
    const y = e.y0 + (e.y1 - e.y0) * t - Math.sin(Math.PI * t) * 22;
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(x, y, 8, 6);
    ctx.fillStyle = '#d9534f';
    ctx.fillRect(x, y, 8, 1);
    if (e.t >= 1) envelopes.splice(i, 1);
  }
  requestAnimationFrame(draw);
}

showLog();
draw();
