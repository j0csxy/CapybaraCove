/**
 * Scenery that carries no meaning for agents: trees, rocks, flowers, palms and seaweed.
 * Absolute world pixels. `npm run check:zones` makes sure each one stands on the right terrain.
 */
import { WORLD } from '../config';

export type Pt = readonly [number, number];
export type ColoredPt = readonly [number, number, string];

const { x: ox, y: oy } = WORLD.office;
const inOffice = (l: ReadonlyArray<Pt>): Pt[] => l.map(([x, y]) => [x + ox, y + oy]);

export const PINES: readonly Pt[] = [
  ...inOffice([[24, 24], [56, 18], [8, 70], [280, 100], [296, 60], [150, 24], [8, 150], [270, 150], [200, 30]]),
  [40, 176], [52, 222], [410, 226], [130, 42], [200, 40], [300, 40], [350, 44],
];

export const ROCKS: readonly Pt[] = [
  ...inOffice([[84, 40], [210, 110], [16, 110], [130, 100], [290, 30]]),
  [60, 80], [396, 236],
];

export const FLOWERS: readonly ColoredPt[] = [
  ...[[70, 100, '#f0a0c0'], [150, 86, '#fff0a0'], [190, 108, '#f0a0c0'], [250, 100, '#fff'], [120, 160, '#fff0a0'], [60, 160, '#f0a0c0'], [36, 102, '#fff']]
    .map(([x, y, c]): ColoredPt => [(x as number) + ox, (y as number) + oy, c as string]),
  [84, 236, '#f0a0c0'], [300, 238, '#fff0a0'], [388, 240, '#fff'],
];

/** One palm on each corner islet. */
export const PALMS: readonly Pt[] = [[29, 24], [445, 22], [27, 298], [449, 300]];

/** Seaweed tufts floating in open water. */
export const WEEDS: readonly Pt[] = [[10, 120], [12, 200], [468, 120], [466, 236], [120, 10], [372, 8], [14, 250], [10, 70]];

export const CHEST: Pt = [356, 178];
