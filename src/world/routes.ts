/**
 * Walking routes from each desk to Michael, along the gaps between desks.
 * Capybaras move in straight lines between these points.
 */
import { WORLD } from '../config';
import type { Point } from '../agents/actor';
import { zoneById } from './zones';

const { x: ox, y: oy } = WORLD.office;
/** The clear horizontal lane between the two desk rows. */
const LANE_Y = oy + 98;
/** The gap between the two desk columns. */
const AISLE_X = ox + 77;
/** The gap between the right desk column and Yuzu's desk. */
const YUZU_AISLE_X = ox + 145;

/** Points from an agent's seat (excluded) to the spot beside Michael (last). */
export function routeToMichael(agentId: string): Point[] {
  const seat = zoneById(`desk-${agentId}`)?.seat;
  const boss = zoneById('tent-michael')?.seat;
  if (!seat || !boss) return [];
  const aisle = agentId === 'yuzu' ? YUZU_AISLE_X : AISLE_X;
  return [
    { x: aisle, y: seat.y },
    { x: aisle, y: LANE_Y },
    { x: boss.x - 22, y: LANE_Y },
  ];
}
