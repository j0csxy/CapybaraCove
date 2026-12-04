/**
 * The zone registry is the single source of truth for what lives where on the island.
 * Renderers, the agent runtime and the docs all read from here.
 * Coordinates are absolute world pixels (see WORLD in config.ts).
 */
import { WORLD } from '../config';

export type ZoneKind = 'office' | 'desk' | 'home' | 'garden' | 'farm' | 'market' | 'recreation' | 'dock';
export type ZoneStatus = 'built' | 'planned';

export interface Rect { x: number; y: number; w: number; h: number }

export interface Zone {
  id: string;
  name: string;
  kind: ZoneKind;
  status: ZoneStatus;
  rect: Rect;
  /** What this place means in the agent harness. */
  purpose: string;
  /** Agent that lives or works here. */
  owner?: string;
  /** Zone this one sits inside. Parent/child pairs are allowed to overlap. */
  parent?: string;
  /** Where the owner stands when working here. */
  seat?: { x: number; y: number };
  /** Position is a placeholder until the zone is built. */
  provisional?: boolean;
}

const O = WORLD.office;
const desk = (id: string, owner: string, name: string, lx: number, ly: number): Zone => ({
  id, name, owner, kind: 'desk', status: 'built', parent: 'office',
  rect: { x: O.x + lx, y: O.y + ly, w: 26, h: 14 },
  seat: { x: O.x + lx + 13, y: O.y + ly + 30 },
  purpose: 'Where an agent runs its terminal session.',
});

const HOME_OWNERS: ReadonlyArray<readonly [string, string]> = [
  ['michael', 'Michael'], ['mochi', 'Mochi'], ['biscuit', 'Biscuit'], ['pudding', 'Pudding'], ['kiwi', 'Kiwi'], ['yuzu', 'Yuzu'],
];

export const ZONES: readonly Zone[] = [
  { id: 'office', name: 'The Office', kind: 'office', status: 'built', rect: { x: O.x, y: O.y, w: O.w, h: O.h }, purpose: 'The shared floor where agents work and message each other.' },
  {
    id: 'tent-michael', name: "Michael's tent", kind: 'desk', status: 'built', owner: 'michael', parent: 'office',
    rect: { x: O.x + 152, y: O.y + 52, w: 48, h: 36 }, seat: { x: O.x + 176, y: O.y + 98 },
    purpose: 'The orchestrator routes tasks, adjudicates and escalates from here.',
  },
  desk('desk-mochi', 'mochi', "Mochi's desk", 32, 52),
  desk('desk-biscuit', 'biscuit', "Biscuit's desk", 96, 52),
  desk('desk-pudding', 'pudding', "Pudding's desk", 32, 116),
  desk('desk-kiwi', 'kiwi', "Kiwi's desk", 96, 116),
  desk('desk-yuzu', 'yuzu', "Yuzu's desk", 160, 128),
  { id: 'hot-spring', name: 'Hot spring', kind: 'recreation', status: 'built', parent: 'office', rect: { x: O.x + 228, y: O.y + 24, w: 52, h: 32 }, purpose: 'Compaction and recovery: an agent soaks while its context is summarised.' },
  { id: 'campfire', name: 'Campfire', kind: 'recreation', status: 'built', parent: 'office', rect: { x: O.x + 222, y: O.y + 118, w: 36, h: 22 }, purpose: 'Idle spot: agents rest here between tasks.' },
  { id: 'dock', name: 'Dock', kind: 'dock', status: 'built', rect: { x: 436, y: 186, w: 44, h: 12 }, purpose: 'Where the outside world arrives: chat bridges, webhooks, visiting agents.' },
  ...HOME_OWNERS.map(([id, name], i): Zone => ({
    id: `home-${id}`, name: `${name}'s lot`, kind: 'home', status: 'planned', owner: id,
    rect: { x: 92 + i * 52, y: 250, w: 32, h: 22 },
    purpose: 'A private home: the agent’s own workspace, memory folder and decor.',
  })),
  { id: 'garden', name: 'Community garden', kind: 'garden', status: 'planned', provisional: true, rect: { x: 36, y: 100, w: 36, h: 48 }, purpose: 'Long-running tasks grow here as plants, and finished work gets harvested.' },
  { id: 'farm', name: 'Farm', kind: 'farm', status: 'planned', provisional: true, rect: { x: 404, y: 100, w: 36, h: 56 }, purpose: 'Scheduled and recurring jobs: crops that come up on a timetable.' },
  { id: 'market', name: 'Market stall', kind: 'market', status: 'planned', provisional: true, rect: { x: 404, y: 166, w: 28, h: 20 }, purpose: 'Skills and capabilities that agents can browse and bring home.' },
];

const inside = (a: Zone, b: Zone): boolean => a.parent === b.id || b.parent === a.id;
const hit = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Pairs of zones that collide without being parent and child. */
export function findOverlaps(zones: readonly Zone[] = ZONES): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (let i = 0; i < zones.length; i++) {
    for (let j = i + 1; j < zones.length; j++) {
      if (!inside(zones[i], zones[j]) && hit(zones[i].rect, zones[j].rect)) out.push([zones[i].id, zones[j].id]);
    }
  }
  return out;
}

export const zoneById = (id: string): Zone | undefined => ZONES.find((z) => z.id === id);
