import assert from 'node:assert/strict';
import { Actor, TIMING } from '../src/agents/actor';
import { AnimationController } from '../src/render/animation';
import { routeToMichael } from '../src/world/routes';
import { ZONES, zoneById } from '../src/world/zones';

let passed = 0;
const test = (name: string, fn: () => void): void => {
  try { fn(); passed++; } catch (e) { console.error(`FAIL: ${name}`); throw e; }
};
const STILL = { dx: 0, dy: 0, working: false, carrying: false };

test('idle never changes', () => {
  const a = new AnimationController();
  const first = a.update(16, STILL);
  for (let i = 0; i < 5000; i++) assert.deepEqual(a.update(16, STILL), first);
  assert.equal(first.pose, 'idle');
  assert.equal(first.frame, 0);
});

test('walking plays all four frames, and stopping returns to idle', () => {
  const a = new AnimationController();
  const seen = new Set<number>();
  for (let i = 0; i < 40; i++) seen.add(a.update(16, { ...STILL, dx: 0.5 }).frame);
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
  const stopped = a.update(16, STILL);
  assert.equal(stopped.pose, 'idle');
  assert.equal(stopped.frame, 0);
});

test('facing follows the direction of travel', () => {
  const a = new AnimationController();
  for (const [dx, dy, want] of [[1, 0, 'right'], [-1, 0, 'left'], [0, 1, 'down'], [0, -1, 'up']] as const) {
    assert.equal(a.update(16, { ...STILL, dx, dy }).facing, want);
  }
});

test('working is a still pose', () => {
  const a = new AnimationController();
  for (let i = 0; i < 200; i++) assert.equal(a.update(16, { ...STILL, working: true }).frame, 0);
});

test('a reaction wears off', () => {
  const a = new AnimationController();
  a.react('surprised', 100);
  assert.equal(a.update(50, STILL).mood, 'surprised');
  assert.equal(a.update(60, STILL).mood, 'neutral');
});

test('a worker works, delivers, comes home and stands still', () => {
  const seat = zoneById('desk-pudding')!.seat!;
  const actor = new Actor(seat);
  assert.ok(actor.assign('tests', { delayMs: 100, workMs: 500, route: routeToMichael('pudding') }));
  assert.equal(actor.assign('another', { delayMs: 0, workMs: 1 }), false);
  const events: string[] = [];
  const poses = new Set<string>();
  let celebrated = false;
  for (let i = 0; i < 2000 && !events.includes('home'); i++) {
    const before = { x: actor.x, y: actor.y };
    events.push(...actor.update(16));
    const s = actor.anim.state;
    poses.add(s.pose);
    const moved = actor.x !== before.x || actor.y !== before.y;
    if (s.pose === 'walk') assert.ok(moved, 'walk pose without movement');
    if (s.mood === 'celebrating' && !moved) celebrated = true;
  }
  assert.deepEqual(events, ['started', 'finished', 'delivered', 'home']);
  assert.deepEqual([...poses].sort(), ['carry', 'idle', 'walk', 'work']);
  assert.ok(celebrated, 'stops to celebrate after delivering');
  assert.deepEqual([actor.x, actor.y], [seat.x, seat.y]);
  // The arriving update still moved; from the next one on it is idle.
  actor.update(16);
  assert.equal(actor.anim.state.pose, 'idle');
  assert.equal(actor.anim.state.facing, 'down');
});

test('long idle turns sleepy but stays put', () => {
  const actor = new Actor({ x: 10, y: 10 });
  for (let t = 0; t <= TIMING.sleepyAfterMs; t += 50) actor.update(50);
  assert.equal(actor.anim.state.mood, 'sleepy');
  assert.equal(actor.anim.state.pose, 'idle');
  assert.deepEqual([actor.x, actor.y], [10, 10]);
  actor.stir();
  actor.update(50);
  assert.equal(actor.anim.state.mood, 'neutral');
});

test('routes do not cross a desk', () => {
  // Desk huts are drawn from 13px above to 22px below the zone's top edge.
  const huts = ZONES.filter((z) => z.id.startsWith('desk-')).map((z) => ({ x: z.rect.x - 2, y: z.rect.y - 13, w: 30, h: 35 }));
  for (const z of ZONES.filter((q) => q.id.startsWith('desk-'))) {
    const points = [z.seat!, ...routeToMichael(z.owner!)];
    assert.equal(points.length, 4, z.id);
    for (let i = 1; i < points.length; i++) {
      for (let k = 0; k <= 100; k++) {
        const x = points[i - 1].x + ((points[i].x - points[i - 1].x) * k) / 100;
        const y = points[i - 1].y + ((points[i].y - points[i - 1].y) * k) / 100;
        const hit = huts.find((h) => x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h);
        assert.ok(!hit, `${z.id} route crosses a desk at ${Math.round(x)},${Math.round(y)}`);
      }
    }
  }
});

console.log(`${passed} animation tests OK`);
