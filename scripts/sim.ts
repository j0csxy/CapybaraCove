/** Crowd simulations used by the tests. */
import { Actor, Corridor, Site, type ActorEvent, type Places } from '../src/agents/actor';
import { REST_ORDER, restSpot, routeToCampfire, routeToMichael, routeToSpring } from '../src/world/routes';
import { zoneById } from '../src/world/zones';

const IDS = REST_ORDER;

/** Two capybaras closer than this (in world pixels) count as overlapping. */
export const OVERLAP = 12;

export function places(id: string, corridor: Corridor, spring: Site): Places {
  return { corridor, spring, toMichael: routeToMichael(id), toCampfire: routeToCampfire(id), toSpring: routeToSpring(id) };
}

export function island(startContext: (i: number) => number = () => 0) {
  const corridor = new Corridor();
  const spring = new Site();
  const boss = new Actor(zoneById('tent-michael')!.seat!);
  const workers = IDS.map((id, i) => new Actor(zoneById(`desk-${id}`)!.seat!, places(id, corridor, spring), startContext(i)));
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
