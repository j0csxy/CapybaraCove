import { RENDER_SCALE, WORLD } from './config';
import { generateIsland, paintFoam, paintIsland } from './world/island';
import { ZONES, findOverlaps } from './world/zones';
import { ROSTER } from './agents/roster';
import { SimulatedAdapter, randomTask } from './agents/adapter';
import { Actor, Corridor, Site, TIMING, type ActorEvent } from './agents/actor';
import { routeToCampfire, routeToMichael, routeToSpring } from './world/routes';
import { Mailbox } from './hive/mailbox';
import { drawCapybara, drawSoaker } from './render/capybara';
import { paintAnimated, paintScenery, paintWater } from './render/scenery';
import { PALETTE } from './palette';

const canvas = document.getElementById('floor') as HTMLCanvasElement;
canvas.width = WORLD.width * RENDER_SCALE;
canvas.height = WORLD.height * RENDER_SCALE;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
// Everything is still positioned in world pixels; only the output is sharper.
ctx.scale(RENDER_SCALE, RENDER_SCALE);
const whoEl = document.getElementById('who') as HTMLElement;
const logEl = document.getElementById('log') as HTMLElement;
const statusEl = document.getElementById('status') as HTMLElement;
const meterEl = document.getElementById('meter') as HTMLElement;
const meterBar = document.getElementById('meter-bar') as HTMLElement;
const meterText = document.getElementById('meter-text') as HTMLElement;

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
const actors = new Map<string, Actor>();
// One walker in the aisle at a time, one soaker in the hot spring at a time.
const corridor = new Corridor();
const spring = new Site();
for (const [id, s] of seats) {
  const spec = ROSTER.find((r) => r.id === id);
  if (spec?.orchestrator) { actors.set(id, new Actor(s)); continue; }
  // Contexts start part-full so the first hot-spring visit does not take an hour.
  const places = { corridor, spring, toMichael: routeToMichael(id), toCampfire: routeToCampfire(id), toSpring: routeToSpring(id) };
  actors.set(id, new Actor(s, places, 10 + Math.floor(Math.random() * 50)));
}

let selected = 'michael';
/** What the selected agent is doing, in words. */
function statusOf(actor: Actor): string {
  switch (actor.phase) {
    case 'incoming': return 'reading a new task';
    case 'working': return `working: ${actor.task}`;
    case 'waiting': return 'waiting for the aisle to clear';
    case 'delivering': return 'carrying a note to Michael';
    case 'reporting': return 'handing over the result';
    case 'returning': return 'walking back to the desk';
    case 'heading': return actor.destination === 'spring' ? 'heading to the hot spring' : 'heading to the campfire';
    case 'resting': return 'napping by the campfire';
    case 'soaking': return 'soaking while the context is summarised';
    default: return actor.anim.state.mood === 'sleepy' ? 'dozing at the desk' : 'idle at the desk';
  }
}
const showLog = (): void => {
  const a = ROSTER.find((r) => r.id === selected);
  whoEl.textContent = a ? `${a.name} · ${a.role}` : '';
  showStatus();
  logEl.textContent = (logs.get(selected) ?? []).join('\n');
  logEl.scrollTop = logEl.scrollHeight;
};
function showStatus(): void {
  const actor = actors.get(selected);
  statusEl.textContent = actor ? statusOf(actor) : '';
  const worker = actor && actor.phase !== undefined && selected !== 'michael';
  meterEl.hidden = !worker;
  if (worker) {
    meterBar.style.width = `${Math.min(100, actor.context)}%`;
    meterBar.dataset.hot = actor.context >= TIMING.compactAt ? 'yes' : 'no';
    meterText.textContent = `context ${Math.round(actor.context)}%`;
  }
}
const write = (id: string, line: string): void => {
  const l = logs.get(id) ?? [];
  l.push(line);
  if (l.length > 60) l.shift();
  logs.set(id, l);
  if (id === selected) showLog();
};
for (const spec of ROSTER) {
  const adapter = new SimulatedAdapter();
  // Idle workers stay quiet: only the orchestrator, busy agents and clock-in lines reach the terminal.
  adapter.onOutput((line) => {
    if (spec.orchestrator || line.startsWith('#') || actors.get(spec.id)?.phase === 'working') write(spec.id, line);
  });
  adapter.start(spec);
}

// Michael hands out work now and then; each assignment shows up as a flying envelope.
const ENVELOPE_MS = 1100;
/** Share of tasks whose result is carried to Michael on foot. */
const HANDOVER_CHANCE = 0.4;
const envelopes: Array<{ x0: number; y0: number; x1: number; y1: number; t: number }> = [];
mailbox.onSend((m) => {
  const a = actors.get(m.from);
  const b = actors.get(m.to);
  // A handover in person is carried, so it has no envelope; every other message flies.
  if (a && b && !(m.kind === 'done' && a.walksOver)) envelopes.push({ x0: a.x, y0: a.y - 22, x1: b.x, y1: b.y - 22, t: 0 });
  // Michael is never assigned work, so sending and receiving is what keeps him awake.
  actors.get('michael')?.stir();
  write(m.from, `-> ${m.to}: ${m.body}`);
  write(m.to, `<- ${m.from}: ${m.body}`);
  mailbox.drain(m.to);
});
const pickFreeWorker = (): string | undefined => {
  const free = ROSTER.filter((r) => !r.orchestrator && actors.get(r.id)?.free);
  return free[Math.floor(Math.random() * free.length)]?.id;
};
// A new task every 4 to 16 seconds, so quiet stretches happen and the napping and soaking are visible.
function scheduleTask(): void {
  setTimeout(() => {
    const id = pickFreeWorker();
    if (id) {
      const task = randomTask();
      // Some results are handed over in person; the rest are sent from the desk.
      const handover = Math.random() < HANDOVER_CHANCE;
      actors.get(id)?.assign(task, { delayMs: ENVELOPE_MS, workMs: 7000 + Math.random() * 8000, handover });
      mailbox.send('michael', id, 'assign', task);
    }
    scheduleTask();
  }, 4000 + Math.random() * 12000);
}
scheduleTask();

// Press Z to see the zone map: built zones solid, planned zones dashed.
let showZones = false;
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'z') showZones = !showZones; });

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * WORLD.width;
  const y = ((e.clientY - r.top) / r.height) * WORLD.height;
  let best = '';
  let bestD = 22;
  for (const [id, s] of actors) {
    const d = Math.hypot(s.x - x, s.y - 15 - y);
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

const NOTES: Partial<Record<ActorEvent, (a: Actor) => string>> = {
  rest: () => '# idle for a while, napping by the campfire (context saved to memory)',
  soak: (a) => `# context at ${Math.round(a.context)}%, compacting in the hot spring`,
  recovered: () => '# compacted, handoff.md written',
};
function updateActors(dt: number): void {
  for (const [id, actor] of actors) {
    const task = actor.task;
    for (const event of actor.update(dt)) {
      const note = NOTES[event];
      if (note) write(id, note(actor));
      // Walked over: the note arrives with the agent. Otherwise it goes out as soon as the work is done.
      const handedOver = event === 'delivered' || (event === 'finished' && !actor.walksOver);
      if (!handedOver) continue;
      mailbox.send(id, 'michael', 'done', task);
      actors.get('michael')?.anim.react('happy', 1600);
    }
  }
}

let frame = 0;
let last = performance.now();
function draw(now: number): void {
  // Capped so a background tab does not teleport anyone when it wakes up.
  const dt = Math.min(Math.max(now - last, 0), 50);
  last = now;
  frame++;
  updateActors(dt);
  // The island stays crisp pixel art.
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(terrain, 0, 0);
  paintFoam(ctx, island, frame);
  paintWater(ctx, frame);
  paintAnimated(ctx, frame);
  if (showZones) drawZones();
  // Nearer capybaras (lower on screen) are drawn last.
  for (const spec of [...ROSTER].sort((a, b) => (actors.get(a.id)?.y ?? 0) - (actors.get(b.id)?.y ?? 0))) {
    const a = actors.get(spec.id);
    if (!a) continue;
    if (a.phase === 'soaking') drawSoaker(ctx, a.x, a.y - 11, spec.accessory);
    else drawCapybara(ctx, { x: a.x, y: a.y, anim: a.anim.state, color: spec.color, accessory: spec.accessory, name: spec.name, crown: spec.orchestrator });
    if (spec.id === selected) {
      ctx.strokeStyle = '#f2c230';
      ctx.strokeRect(a.x - 15, a.y - 33, 30, 37);
    }
  }
  for (let i = envelopes.length - 1; i >= 0; i--) {
    const e = envelopes[i];
    e.t += dt / ENVELOPE_MS;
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

// Open the page with ?debug to poke at the agents from the console (used for screenshots and tests).
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __cove: { actors, select: (id: string) => { selected = id; showLog(); } } });
showLog();
setInterval(showStatus, 250);
requestAnimationFrame(draw);
