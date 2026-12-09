/**
 * Walking routes from each desk to the places agents go. Capybaras move in straight lines between
 * these points, along the gaps between desks, and every route ends on the spot where the agent stays.
 *
 *   to Michael   along the lane between the desk rows
 *   to the spring   up the aisle and along the north edge of the office
 *   to the campfire   down the aisle and along the south edge of the office
 *   to a cottage   down the aisle, along the south lane and up the gap beside the lot to the doorstep
 */
import { WORLD } from '../config';
import type { Point } from '../agents/actor';
import { zoneById } from './zones';

const { x: ox, y: oy } = WORLD.office;
/** The clear horizontal lane between the two desk rows, just clear of the seated top row. */
const LANE_Y = oy + 102;
/** North of the top desk row, so a walker passes behind the huts. */
const NORTH_Y = oy + 34;
/** South of the lower desk row and Yuzu's seat, clear of the home lots. */
const SOUTH_Y = oy + 196;
/** The gap between the two desk columns. */
const AISLE_X = ox + 77;
/** The gap between the right desk column and Yuzu's desk. */
const YUZU_AISLE_X = ox + 145;

/** Order of the rest spots around the campfire, left to right. */
export const REST_ORDER = ['mochi', 'biscuit', 'pudding', 'kiwi', 'yuzu'] as const;
/** Space between two napping capybaras. */
const REST_GAP = 26;

const aisleOf = (agentId: string): number => (agentId === 'yuzu' ? YUZU_AISLE_X : AISLE_X);
const seatOf = (agentId: string): Point | undefined => zoneById(`desk-${agentId}`)?.seat;

/** Where an agent sleeps by the campfire. */
export function restSpot(agentId: string): Point | undefined {
  const fire = zoneById('campfire')?.rect;
  const i = REST_ORDER.indexOf(agentId as (typeof REST_ORDER)[number]);
  if (!fire || i < 0) return undefined;
  return { x: fire.x - 16 + REST_GAP * i, y: fire.y + 34 };
}

/** Where a soaking agent stands, with the water up to its shoulders. */
export function soakSpot(): Point | undefined {
  const sp = zoneById('hot-spring')?.rect;
  return sp ? { x: sp.x + 26, y: sp.y + 31 } : undefined;
}

/** Points from an agent's seat (excluded) to the spot beside Michael (last). */
export function routeToMichael(agentId: string): Point[] {
  const seat = seatOf(agentId);
  const boss = zoneById('tent-michael')?.seat;
  if (!seat || !boss) return [];
  const aisle = aisleOf(agentId);
  return [
    { x: aisle, y: seat.y },
    { x: aisle, y: LANE_Y },
    { x: boss.x - 26, y: boss.y },
  ];
}

export function routeToCampfire(agentId: string): Point[] {
  const seat = seatOf(agentId);
  const spot = restSpot(agentId);
  if (!seat || !spot) return [];
  const aisle = aisleOf(agentId);
  return [
    { x: aisle, y: seat.y },
    { x: aisle, y: SOUTH_Y },
    { x: spot.x, y: SOUTH_Y },
    spot,
  ];
}

export function routeToSpring(agentId: string): Point[] {
  const seat = seatOf(agentId);
  const sp = zoneById('hot-spring')?.rect;
  const spot = soakSpot();
  if (!seat || !sp || !spot) return [];
  const aisle = aisleOf(agentId);
  return [
    { x: aisle, y: seat.y },
    { x: aisle, y: NORTH_Y },
    { x: sp.x - 12, y: NORTH_Y },
    spot,
  ];
}

/** The spot in front of a cottage door where an agent stands before going in. */
export function doorstep(agentId: string): Point | undefined {
  const lot = zoneById(`home-${agentId}`)?.rect;
  return lot ? { x: lot.x + 16, y: lot.y + 30 } : undefined;
}

/** The last stretch: along the south lane, up the gap beside the lot (the last lot uses its left side) and to the door. */
function cottageTail(agentId: string): Point[] {
  const lot = zoneById(`home-${agentId}`)?.rect;
  const step = doorstep(agentId);
  if (!lot || !step) return [];
  const gap = lot.x + (agentId === 'yuzu' ? -10 : 42);
  return [{ x: gap, y: SOUTH_Y }, { x: gap, y: step.y }, step];
}

/** Points from an agent's seat (excluded) to its cottage door (last). */
export function routeToCottage(agentId: string): Point[] {
  const tail = cottageTail(agentId);
  if (!tail.length) return [];
  if (agentId === 'michael') {
    const boss = zoneById('tent-michael')?.seat;
    if (!boss) return [];
    return [{ x: boss.x - 26, y: boss.y }, { x: AISLE_X, y: LANE_Y }, { x: AISLE_X, y: SOUTH_Y }, ...tail];
  }
  const seat = seatOf(agentId);
  if (!seat) return [];
  const aisle = aisleOf(agentId);
  return [{ x: aisle, y: seat.y }, { x: aisle, y: SOUTH_Y }, ...tail];
}

/** From a napping spot straight to the cottage along the south lane, without going back to the desk first. */
export function routeRestToCottage(agentId: string): Point[] {
  const spot = restSpot(agentId);
  const tail = cottageTail(agentId);
  if (!spot || !tail.length) return [];
  return [{ x: spot.x, y: SOUTH_Y }, ...tail];
}
