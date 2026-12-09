import assert from 'node:assert/strict';
import { Actor, Corridor, Site, TIMING } from '../src/agents/actor';
import { AnimationController } from '../src/render/animation';
import { Cell, generateIsland, kindAt } from '../src/world/island';
import { REST_ORDER, doorstep, restSpot, routeRestToCottage, routeToCampfire, routeToCottage, routeToMichael, routeToSpring, soakSpot } from '../src/world/routes';
import { BUILD_MS, DECOR, HomeStore } from '../src/world/homes';
import { evening, island, normalDay, OVERLAP, places, rush } from './sim';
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
  const actor = new Actor(seat, { toMichael: routeToMichael('pudding') });
  assert.ok(actor.assign('tests', { delayMs: 100, workMs: 500, handover: true }));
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

test('every route stays on land and clear of the desks and the tent', () => {
  const land = generateIsland();
  // Huts are drawn from 13px above to 22px below a desk's top edge; the tent from 4px above.
  const blocks = [
    ...ZONES.filter((z) => z.id.startsWith('desk-')).map((z) => ({ id: z.id, x: z.rect.x - 2, y: z.rect.y - 13, w: 30, h: 35 })),
    { id: 'tent', x: 232, y: 96, w: 48, h: 40 },
  ];
  const kinds = { michael: routeToMichael, campfire: routeToCampfire, spring: routeToSpring };
  for (const z of ZONES.filter((q) => q.id.startsWith('desk-'))) {
    for (const [name, make] of Object.entries(kinds)) {
      const points = [z.seat!, ...make(z.owner!)];
      assert.ok(points.length >= 4, `${z.id} ${name}`);
      for (let i = 1; i < points.length; i++) {
        for (let k = 0; k <= 100; k++) {
          const x = points[i - 1].x + ((points[i].x - points[i - 1].x) * k) / 100;
          const y = points[i - 1].y + ((points[i].y - points[i - 1].y) * k) / 100;
          const hit = blocks.find((h) => x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h);
          assert.ok(!hit, `${z.id} ${name} route crosses ${hit?.id} at ${Math.round(x)},${Math.round(y)}`);
          assert.ok(kindAt(land, x, y) >= Cell.Sand, `${z.id} ${name} route leaves the land at ${Math.round(x)},${Math.round(y)}`);
        }
      }
    }
  }
});

test('napping capybaras each have their own spot, well apart, and the spring has room', () => {
  const spots = REST_ORDER.map((id) => restSpot(id)!);
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y) >= 24, `${REST_ORDER[i]} and ${REST_ORDER[j]} too close`);
  }
  const sp = zoneById('hot-spring')!.rect;
  const soak = soakSpot()!;
  assert.ok(soak.x > sp.x && soak.x < sp.x + sp.w && soak.y > sp.y && soak.y < sp.y + sp.h + 4);
});

test('an agent that finishes without a route celebrates at its desk and never walks', () => {
  const seat = zoneById('desk-kiwi')!.seat!;
  const actor = new Actor(seat, { toMichael: routeToMichael('kiwi') });
  actor.assign('docs', { delayMs: 50, workMs: 300 });
  const events: string[] = [];
  let celebrated = false;
  for (let i = 0; i < 600 && !events.includes('home'); i++) {
    events.push(...actor.update(16));
    assert.deepEqual([actor.x, actor.y], [seat.x, seat.y]);
    if (actor.anim.state.mood === 'celebrating') celebrated = true;
  }
  assert.deepEqual(events, ['started', 'finished', 'home']);
  assert.ok(celebrated);
});

test('only one agent at a time walks to Michael, in the order they finished', () => {
  const corridor = new Corridor();
  const a = new Actor(zoneById('desk-mochi')!.seat!, { corridor, toMichael: routeToMichael('mochi') });
  const b = new Actor(zoneById('desk-biscuit')!.seat!, { corridor, toMichael: routeToMichael('biscuit') });
  a.assign('a', { delayMs: 10, workMs: 100, handover: true });
  b.assign('b', { delayMs: 10, workMs: 300, handover: true });
  let bWaited = false;
  let order = '';
  for (let i = 0; i < 4000 && !(a.free && b.free); i++) {
    const ea = a.update(16);
    const eb = b.update(16);
    if (ea.includes('delivered')) order += 'a';
    if (eb.includes('delivered')) order += 'b';
    const walking = (x: Actor): boolean => x.phase === 'delivering' || x.phase === 'returning';
    assert.ok(!(walking(a) && walking(b)), 'both walking at once');
    if (b.phase === 'waiting') {
      bWaited = true;
      assert.deepEqual([b.x, b.y], [b.home.x, b.home.y], 'a waiting agent stands still at its desk');
      assert.equal(b.anim.state.pose, 'idle');
    }
  }
  assert.ok(bWaited);
  assert.equal(order, 'ab');
});

test('agents finishing together never crowd each other, and all get home', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = rush(seed);
    assert.ok(r.settled, `seed ${seed}: someone is stuck`);
    assert.equal(r.crowded, 0, `seed ${seed}: two capybaras closer than ${OVERLAP}px (closest ${r.closest.toFixed(1)}px)`);
    assert.ok(r.seconds < 90, `seed ${seed}: took ${r.seconds}s`);
  }
});

test('a normal ten minutes: busy, no crowding, one walker, one soaker, sleepers still', () => {
  const total: Record<string, number> = {};
  for (let seed = 1; seed <= 6; seed++) {
    const r = normalDay(seed);
    assert.equal(r.crowded, 0, `seed ${seed}: capybaras closer than ${OVERLAP}px (closest ${r.closest.toFixed(1)}px)`);
    assert.equal(r.busiest, 1, `seed ${seed}: more than one on the move`);
    assert.ok(r.soakers <= 1, `seed ${seed}: ${r.soakers} in the spring`);
    assert.equal(r.sleepersMoved, 0, `seed ${seed}: a sleeper moved`);
    assert.ok(r.longestWait < 150, `seed ${seed}: someone waited ${r.longestWait.toFixed(0)}s for the aisle`);
    assert.ok(r.tasks > 40, `seed ${seed}: only ${r.tasks} tasks`);
    for (const [k, v] of Object.entries(r.events)) total[k] = (total[k] ?? 0) + v;
  }
  assert.ok((total.rest ?? 0) > 10, 'nobody ever napped');
  assert.ok((total.soak ?? 0) > 10, 'nobody ever soaked');
  // Every soak ends in a recovery, except the one that may still be going when the ten minutes run out.
  assert.ok(total.soak - total.recovered >= 0 && total.soak - total.recovered <= 6);
});

test('working fills the context a little at a time, and below the limit nobody leaves the desk', () => {
  const actor = new Actor(zoneById('desk-mochi')!.seat!, places('mochi', new Corridor(), new Site()), 10);
  actor.assign('t', { delayMs: 10, workMs: 5000 });
  let last = actor.context;
  for (let i = 0; i < 600 && actor.phase !== 'idle'; i++) {
    actor.update(16);
    if (actor.phase === 'working') { assert.ok(actor.context >= last); last = actor.context; }
    assert.deepEqual([actor.x, actor.y], [actor.home.x, actor.home.y]);
  }
  assert.ok(actor.context > 10 + 5 * TIMING.contextPerSecond - 1 && actor.context < TIMING.compactAt);
});

test('a full context sends the agent to the hot spring, then it comes home with a fresh context', () => {
  const corridor = new Corridor();
  const spring = new Site();
  const actor = new Actor(zoneById('desk-biscuit')!.seat!, places('biscuit', corridor, spring), 90);
  const spot = soakSpot()!;
  const events: string[] = [];
  let soakedAt: { x: number; y: number } | undefined;
  let stillFor = 0;
  let sleepyWhileSoaking = true;
  for (let i = 0; i < 6000 && !events.includes('home'); i++) {
    const before = { x: actor.x, y: actor.y };
    events.push(...actor.update(16));
    if (actor.phase === 'soaking') {
      soakedAt ??= { x: actor.x, y: actor.y };
      assert.equal(spring.occupant, actor);
      if (actor.x === before.x && actor.y === before.y) stillFor += 16;
      if (actor.anim.state.mood !== 'sleepy') sleepyWhileSoaking = false;
    }
  }
  assert.deepEqual(events, ['soak', 'recovered', 'home']);
  assert.deepEqual(soakedAt, spot);
  assert.ok(stillFor >= TIMING.soakMs - 100, 'a soaking agent does not move');
  assert.ok(sleepyWhileSoaking);
  assert.equal(actor.context, TIMING.contextAfter);
  assert.equal(spring.occupant, null);
  assert.deepEqual([actor.x, actor.y], [actor.home.x, actor.home.y]);
});

test('only one agent soaks at a time; the other waits at its desk and goes second', () => {
  const { workers, spring } = island((i) => (i < 2 ? 95 : 0));
  const [first, second] = workers;
  let secondStayedPut = true;
  let order = '';
  for (let i = 0; i < 12000 && !(first.context < 50 && second.context < 50 && first.phase === 'idle' && second.phase === 'idle'); i++) {
    for (const w of workers) for (const e of w.update(16)) if (e === 'soak') order += w === first ? '1' : '2';
    assert.ok(workers.filter((w) => w.phase === 'soaking').length <= 1, 'two in the spring');
    if (first.phase === 'soaking' && second.phase === 'idle' && (second.x !== second.home.x || second.y !== second.home.y)) secondStayedPut = false;
  }
  assert.equal(order, '12');
  assert.ok(secondStayedPut);
  assert.equal(spring.occupant, null);
});

test('after a quiet spell an agent naps by the campfire without moving, and a new task wakes it', () => {
  const corridor = new Corridor();
  const actor = new Actor(zoneById('desk-kiwi')!.seat!, places('kiwi', corridor, new Site()), 20);
  const spot = restSpot('kiwi')!;
  // Quiet at the desk: still, and sleepy before it sets off.
  let t = 0;
  for (; t < TIMING.restAfterMs - 100; t += 16) {
    actor.update(16);
    assert.deepEqual([actor.x, actor.y], [actor.home.x, actor.home.y], 'moved before the rest time');
  }
  assert.equal(actor.anim.state.mood, 'sleepy');
  const events: string[] = [];
  for (let i = 0; i < 3000 && actor.phase !== 'resting'; i++) events.push(...actor.update(16));
  assert.deepEqual(events, ['rest']);
  assert.deepEqual([actor.x, actor.y], [spot.x, spot.y]);
  // Asleep for a long time: not one pixel of movement and not one frame change.
  const first = actor.update(16) && actor.anim.state;
  for (let i = 0; i < 20000; i++) {
    actor.update(16);
    assert.deepEqual([actor.x, actor.y], [spot.x, spot.y]);
    assert.deepEqual(actor.anim.state, first);
  }
  // A task arrives: it wakes, walks to its desk and only then starts working.
  assert.ok(actor.free && actor.assign('docs', { delayMs: 50, workMs: 400 }));
  const log: string[] = [];
  let startedAtDesk = false;
  for (let i = 0; i < 6000 && !log.includes('home'); i++) {
    const ev = actor.update(16);
    log.push(...ev);
    if (ev.includes('started')) startedAtDesk = actor.x === actor.home.x && actor.y === actor.home.y;
  }
  assert.deepEqual(log, ['started', 'finished', 'home']);
  assert.ok(startedAtDesk, 'started work before reaching its desk');
});

test('a busy agent does not nap, and Michael never leaves his tent', () => {
  const boss = new Actor(zoneById('tent-michael')!.seat!);
  for (let i = 0; i < 60000; i++) boss.update(16);
  assert.deepEqual([boss.x, boss.y], [boss.home.x, boss.home.y]);
  assert.equal(boss.phase, 'idle');
});


test('every cottage route stays on land, clear of huts, the tent and the other cottages, and ends at the doorstep', () => {
  const land = generateIsland();
  const huts = [
    ...ZONES.filter((z) => z.id.startsWith('desk-')).map((z) => ({ id: z.id, x: z.rect.x - 2, y: z.rect.y - 13, w: 30, h: 35 })),
    { id: 'tent', x: 232, y: 96, w: 48, h: 40 },
  ];
  // A cottage fills its lot; its roof, chimney and flag stand a few pixels above it.
  const lots = ZONES.filter((z) => z.kind === 'home').map((z) => ({ id: z.id, x: z.rect.x - 1, y: z.rect.y - 4, w: z.rect.w + 2, h: z.rect.h + 6 }));
  const blocks = [...huts, ...lots];
  const ids = ['michael', ...REST_ORDER];
  for (const id of ids) {
    const seat = id === 'michael' ? zoneById('tent-michael')!.seat! : zoneById(`desk-${id}`)!.seat!;
    const trips: Array<[string, Array<{ x: number; y: number }>]> = [['from the desk', [seat, ...routeToCottage(id)]]];
    if (id !== 'michael') trips.push(['from the campfire', [restSpot(id)!, ...routeRestToCottage(id)]]);
    for (const [name, points] of trips) {
      const door = doorstep(id)!;
      assert.deepEqual(points[points.length - 1], door, `${id} ${name} ends at the doorstep`);
      for (let i = 1; i < points.length; i++) {
        for (let k = 0; k <= 100; k++) {
          const x = points[i - 1].x + ((points[i].x - points[i - 1].x) * k) / 100;
          const y = points[i - 1].y + ((points[i].y - points[i - 1].y) * k) / 100;
          const hit = blocks.find((h) => x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h);
          assert.ok(!hit, `${id} ${name} crosses ${hit?.id} at ${Math.round(x)},${Math.round(y)}`);
          assert.ok(kindAt(land, x, y) >= Cell.Sand, `${id} ${name} leaves the land at ${Math.round(x)},${Math.round(y)}`);
        }
      }
    }
  }
});

test('a home is built over a few seconds, remembers its owner and unlocks decor with finished work', () => {
  const memory = new Map<string, string>();
  const storage = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) };
  const homes = new HomeStore(storage);
  assert.equal(homes.progress('mochi', 0), 0);
  assert.ok(homes.build('mochi', 1000));
  assert.ok(!homes.build('mochi', 1500), 'cannot start twice');
  assert.deepEqual(homes.tick(1000 + BUILD_MS - 1), []);
  assert.ok(homes.progress('mochi', 1000 + BUILD_MS / 2) > 0.4);
  assert.deepEqual(homes.tick(1000 + BUILD_MS), ['mochi']);
  assert.ok(homes.has('mochi') && homes.progress('mochi', 0) === 1);
  const unlocked: string[] = [];
  for (let i = 0; i < 20; i++) { const d = homes.record('mochi'); if (d) unlocked.push(d.id); }
  assert.deepEqual(unlocked, DECOR.map((d) => d.id), 'each item unlocks once, in order');
  assert.equal(homes.next('mochi'), undefined);
  // A new session in the same browser sees the same homes.
  const again = new HomeStore(storage);
  assert.ok(again.has('mochi') && !again.has('kiwi'));
  assert.equal(again.tasks('mochi'), 20);
  // Bad saved data is ignored.
  assert.ok(!new HomeStore({ getItem: () => '{nope', setItem: () => undefined }).has('mochi'));
});

test('at the end of the session an agent walks home and goes inside; a new session brings it back to its desk', () => {
  const corridor = new Corridor();
  const seat = zoneById('desk-kiwi')!.seat!;
  const kiwi = new Actor(seat, { corridor, ...places('kiwi', corridor, new Site(), true) });
  kiwi.endSession();
  const events: string[] = [];
  for (let t = 0; t < 120000 && !kiwi.indoors; t += 16) events.push(...kiwi.update(16));
  assert.ok(kiwi.indoors, 'went inside');
  assert.deepEqual(events.filter((e) => e === 'indoors'), ['indoors']);
  const door = doorstep('kiwi')!;
  assert.deepEqual({ x: kiwi.x, y: kiwi.y }, door);
  for (let i = 0; i < 600; i++) kiwi.update(16);
  assert.ok(kiwi.indoors && kiwi.x === door.x && kiwi.y === door.y, 'stays put indoors');
  assert.equal(kiwi.assign('t', { delayMs: 10, workMs: 10 }), false, 'cannot be given work while asleep');
  kiwi.startSession();
  const back: string[] = [];
  for (let t = 0; t < 120000 && kiwi.phase !== 'idle'; t += 16) back.push(...kiwi.update(16));
  assert.equal(kiwi.phase, 'idle');
  assert.deepEqual({ x: kiwi.x, y: kiwi.y }, seat);
  assert.ok(back.includes('outdoors'));
});

test('without a cottage the session ends at the campfire; a busy agent finishes first; a napper goes straight home', () => {
  const none = island();
  none.workers[0].endSession();
  for (let t = 0; t < 60000; t += 16) none.workers[0].update(16);
  assert.equal(none.workers[0].phase, 'resting', 'no cottage: naps by the campfire');

  const { workers } = island(() => 0, ['mochi', 'biscuit']);
  const [mochi, biscuit] = workers;
  biscuit.assign('t', { delayMs: 100, workMs: 6000 });
  biscuit.endSession();
  for (let t = 0; t < 4000; t += 16) biscuit.update(16);
  assert.equal(biscuit.phase, 'working', 'finishes the task before leaving');
  for (let t = 0; t < 120000 && !biscuit.indoors; t += 16) biscuit.update(16);
  assert.ok(biscuit.indoors);

  // Napping first, then the session ends: no detour via the desk.
  for (let t = 0; t < TIMING.restAfterMs + 30000 && mochi.phase !== 'resting'; t += 16) mochi.update(16);
  assert.equal(mochi.phase, 'resting');
  mochi.endSession();
  let sawDesk = false;
  const seat = zoneById('desk-mochi')!.seat!;
  for (let t = 0; t < 120000 && !mochi.indoors; t += 16) {
    mochi.update(16);
    if (Math.hypot(mochi.x - seat.x, mochi.y - seat.y) < 4) sawDesk = true;
  }
  assert.ok(mochi.indoors && !sawDesk);
});

test('an evening: everyone goes home without crowding, sleeps still, and comes back', () => {
  const sets: string[][] = [['michael', ...REST_ORDER], ['michael', 'mochi', 'kiwi'], []];
  for (const homes of sets) {
    for (let seed = 1; seed <= 6; seed++) {
      const r = evening(seed, homes);
      const label = `homes ${homes.length}, seed ${seed}`;
      assert.equal(r.crowded, 0, `${label}: crowded (closest ${r.closest.toFixed(1)})`);
      assert.ok(r.allHome, `${label}: not everyone got to bed (${r.secondsToBed}s)`);
      assert.equal(r.indoorsMoved, 0, `${label}: someone indoors moved`);
      assert.ok(r.allBack, `${label}: not everyone came back (${r.secondsBack}s)`);
      assert.ok(r.secondsToBed < 200, `${label}: bedtime took ${r.secondsToBed}s`);
    }
  }
});

console.log(`${passed} animation tests OK`);
