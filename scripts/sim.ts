/** Crowd simulations used by the tests. */
import { Actor, Corridor, Site, type ActorEvent, type Places } from '../src/agents/actor';
import { REST_ORDER, restSpot, routeRestToCottage, routeToCampfire, routeToCottage, routeToMichael, routeToSpring } from '../src/world/routes';
import { zoneById } from '../src/world/zones';

const IDS = REST_ORDER;

/** Two capybaras closer than this (in world pixels) count as overlapping. */
export const OVERLAP = 12;

export function places(id: string, corridor: Corridor, spring: Site, hasHome = false): Places {
  const p: Places = { corridor, spring, toMichael: routeToMichael(id), toCampfire: routeToCampfire(id), toSpring: routeToSpring(id) };
  if (hasHome) { p.toCottage = routeToCottage(id); p.restToCottage = routeRestToCottage(id); }
  return p;
}

/** `homes` lists who has a cottage (Michael is 'michael'). */
export function island(startContext: (i: number) => number = () => 0, homes: readonly string[] = []) {
  const corridor = new Corridor();
  const spring = new Site();
  const bossPlaces: Places = { corridor };
  if (homes.includes('michael')) bossPlaces.toCottage = routeToCottage('michael');
  const boss = new Actor(zoneById('tent-michael')!.seat!, bossPlaces);
  const workers = IDS.map((id, i) => new Actor(zoneById(`desk-${id}`)!.seat!, places(id, corridor, spring, homes.includes(id)), startContext(i)));
  return { boss, workers, everyone: [boss, ...workers], corridor, spring };
}

export function lcg(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const walking = (a: Actor): boolean => a.phase === 'delivering' || a.phase === 'returning' || a.phase === 'heading';

/** Everyone finishes at once and has to walk to Michael. */
/** Finishing agents that wait long enough go off for a nap, so "settled" means at the desk or asleep at their own spot. */
export function rush(seed: number): { closest: number; crowded: number; settled: boolean; seconds: number } {
  const rand = lcg(seed);
  const { workers, everyone } = island();
  workers.forEach((w) => w.assign('t', { delayMs: 100, workMs: 500 + rand() * 1500, handover: true }));
  let closest = Infinity;
  let crowded = 0;
  let t = 0;
  for (; t < 180000 && !workers.every((w) => w.free); t += 16) {
    workers.forEach((w) => w.update(16));
    for (let i = 0; i < everyone.length; i++) {
      for (let j = i + 1; j < everyone.length; j++) {
        const d = Math.hypot(everyone[i].x - everyone[j].x, everyone[i].y - everyone[j].y);
        closest = Math.min(closest, d);
        if (d < OVERLAP) crowded++;
      }
    }
  }
  const settled = workers.every((w, i) => {
    const spot = restSpot(IDS[i])!;
    return (w.phase === 'idle' && w.x === w.home.x && w.y === w.home.y) || (w.phase === 'resting' && w.x === spot.x && w.y === spot.y);
  });
  return { closest, crowded, settled, seconds: t / 1000 };
}

export interface DayReport {
  crowded: number;
  closest: number;
  tasks: number;
  handovers: number;
  events: Record<string, number>;
  /** Most capybaras on the move at once. */
  busiest: number;
  /** Most soaking at once. */
  soakers: number;
  /** Longest anyone stood waiting for the aisle, in seconds. */
  longestWait: number;
  /** Frames where a napping or soaking capybara moved. */
  sleepersMoved: number;
}

/**
 * The island as it runs: a task every 4 to 16 seconds for a random free worker, 40% handed over in person,
 * agents starting with different amounts of context.
 */
export function normalDay(seed: number, minutes = 10): DayReport {
  const rand = lcg(seed);
  const { workers, everyone } = island(() => 10 + rand() * 60);
  const r: DayReport = { crowded: 0, closest: Infinity, tasks: 0, handovers: 0, events: {}, busiest: 0, soakers: 0, longestWait: 0, sleepersMoved: 0 };
  const waited = workers.map(() => 0);
  const last = workers.map((w) => ({ x: w.x, y: w.y, asleep: false }));
  let next = 2000;
  for (let t = 0; t < minutes * 60000; t += 16) {
    if (t >= next) {
      next = t + 4000 + rand() * 12000;
      const free = workers.filter((w) => w.free);
      const pick = free[Math.floor(rand() * free.length)];
      const walks = rand() < 0.4;
      if (pick?.assign('t', { delayMs: 1100, workMs: 7000 + rand() * 8000, handover: walks })) {
        r.tasks++;
        if (walks) r.handovers++;
      }
    }
    workers.forEach((w, i) => {
      const evs: ActorEvent[] = w.update(16);
      for (const e of evs) r.events[e] = (r.events[e] ?? 0) + 1;
      const asleep = w.phase === 'resting' || w.phase === 'soaking';
      // Only count frames after the one on which it lay down.
      if (asleep && last[i].asleep && (w.x !== last[i].x || w.y !== last[i].y)) r.sleepersMoved++;
      last[i] = { x: w.x, y: w.y, asleep };
      waited[i] = w.phase === 'waiting' ? waited[i] + 0.016 : 0;
      r.longestWait = Math.max(r.longestWait, waited[i]);
    });
    r.busiest = Math.max(r.busiest, workers.filter(walking).length);
    r.soakers = Math.max(r.soakers, workers.filter((w) => w.phase === 'soaking').length);
    for (let i = 0; i < everyone.length; i++) {
      for (let j = i + 1; j < everyone.length; j++) {
        const d = Math.hypot(everyone[i].x - everyone[j].x, everyone[i].y - everyone[j].y);
        r.closest = Math.min(r.closest, d);
        if (d < OVERLAP) r.crowded++;
      }
    }
  }
  return r;
}

export interface EveningReport {
  crowded: number;
  closest: number;
  /** Everyone with a cottage ended up indoors; everyone without one is resting at the campfire or still at a desk. */
  allHome: boolean;
  /** Seconds from "end session" until the last one went in. */
  secondsToBed: number;
  /** After "start session", everyone is back at a desk, idle. */
  allBack: boolean;
  secondsBack: number;
  /** Frames where an indoor capybara moved. */
  indoorsMoved: number;
  events: Record<string, number>;
}

/** A busy few minutes, then the session ends (some agents napping, some working), then it starts again. */
export function evening(seed: number, homes: readonly string[]): EveningReport {
  const rand = lcg(seed);
  const { boss, workers, everyone } = island(() => 10 + rand() * 60, homes);
  const r: EveningReport = { crowded: 0, closest: Infinity, allHome: false, secondsToBed: 0, allBack: false, secondsBack: 0, indoorsMoved: 0, events: {} };
  const all = [boss, ...workers];
  const names = ['michael', ...IDS];
  const step = (): void => {
    all.forEach((a) => { for (const e of a.update(16)) r.events[e] = (r.events[e] ?? 0) + 1; });
    for (let i = 0; i < everyone.length; i++) {
      if (everyone[i].indoors) continue;
      for (let j = i + 1; j < everyone.length; j++) {
        if (everyone[j].indoors) continue;
        const d = Math.hypot(everyone[i].x - everyone[j].x, everyone[i].y - everyone[j].y);
        r.closest = Math.min(r.closest, d);
        if (d < OVERLAP) r.crowded++;
      }
    }
  };
  // Work for a while so some are mid-task and some are napping.
  let next = 1000;
  for (let t = 0; t < 120000; t += 16) {
    if (t >= next) {
      next = t + 4000 + rand() * 12000;
      const free = workers.filter((w) => w.free);
      free[Math.floor(rand() * free.length)]?.assign('t', { delayMs: 1100, workMs: 7000 + rand() * 8000, handover: rand() < 0.4 });
    }
    step();
  }
  all.forEach((a) => a.endSession());
  const rested = (a: Actor, name: string): boolean => (homes.includes(name) ? a.indoors : a.phase === 'resting' || a.phase === 'idle');
  let t = 0;
  for (; t < 400000 && !all.every((a, i) => rested(a, names[i])); t += 16) step();
  r.secondsToBed = t / 1000;
  r.allHome = all.every((a, i) => rested(a, names[i]));
  const still = all.map((a) => ({ x: a.x, y: a.y }));
  for (let k = 0; k < 600; k++) {
    step();
    all.forEach((a, i) => { if (a.indoors && (a.x !== still[i].x || a.y !== still[i].y)) r.indoorsMoved++; });
  }
  all.forEach((a) => a.startSession());
  let u = 0;
  // Those that napped at the campfire stay there until a task arrives, so "back" means: nobody is indoors or walking.
  const settled = (a: Actor): boolean => a.phase === 'idle' || a.phase === 'resting';
  for (; u < 400000 && !all.every(settled); u += 16) step();
  r.secondsBack = u / 1000;
  r.allBack = all.every(settled);
  return r;
}
