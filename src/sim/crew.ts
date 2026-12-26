// where the men of a gun crew stand, and when they change places.
import type { GunType } from './sim.ts';

export type Post = readonly [x: number, z: number, face: number]; // to the gun's left, ahead of the axle, and which way he looks
export const FAMILY = ['muzzle', 'breech', 'nest', 'bolt', 'haul', 'tube'] as const;
export type Family = (typeof FAMILY)[number];
export const family = (T: GunType): Family => (T.rapid ? 'nest' : T.bolt ? 'bolt' : T.quiet ? 'haul' : T.lob ? 'tube' : T.breech ? 'breech' : 'muzzle');

const STAY: Record<Exclude<Family, 'muzzle'>, Post[]> = {
  nest: [[0, -0.95, 0], [-0.66, -0.35, 0.5], [1.5, -1.5, 0], [-1.7, -1.9, 0], [0.4, -3, 0], [2.4, -2.6, 0], [-2.4, -2.8, 0]],
  breech: [[-0.5, -0.92, 0.1], [0.5, -1.12, -0.75], [1.05, -1.95, -0.9], [-1.05, -1.75, 0.15], [1.05, -2.75, 0.9]],
  bolt: [[0, -1.28, 0], [0.62, -0.1, -1.4], [-1.15, -0.75, 0.2]],
  haul: [[0.4, 1.5, 2.9], [-0.42, 1.55, -2.9], [0.03, 2.1, 3.14], [0.62, -2.4, -1.57]],
  tube: [[-0.6, -0.04, 1.35], [0.58, -0.24, -0.95], [0.3, -1.25, -0.6]],
};
// a fired gun rolls back, stands, and is run up again
export const BACK = 0.95, UP = 4.2;
export const rolled = (e: number) => (e < 0 || e > UP ? 0 : e < 0.16 ? (e / 0.16) * (2 - e / 0.16) : e < 1.6 ? 1 : 1 - (e - 1.6) / (UP - 1.6));
export const loading = (e: number, left: number) => e >= UP - 0.3 && left > 0.3;

// e = seconds since the last shot, left = how much of the loading is still to do, from 1 to 0
export function posts(T: GunType, e: number, left: number): Post[] {
  const f = family(T); if (f !== 'muzzle') return STAY[f]; const n = T.nose ?? 1, b = BACK * rolled(e);
  const far: Post[] = e > 0.5 && e < 5 ? [[0.62, -6.2, 3.1], [-0.62, -6.2, -3.1]] : [[1.35, -2.7, -0.5], [-1.4, -2.75, 0.5]]; // two men fetch the next round from the limber
  if (e > 0.5 && e < UP) return [[1.25, 0.45, -0.7], [-1.1, -0.75 - b, 0], [1.1, -0.75 - b, 0], [-1.35, -1.9, 0.5], [0, -2.75 - b, 0], ...far];
  if (loading(e, left)) return [[0.42, n + 1.2, -1.57], [-0.52, n + 0.3, 1.57], [0.6, -1.12, -1.3], [-1.05, -1.3, 0.9], [0.12, -2.75, 0], ...far];
  return [[1.25, 0.45, -0.7], [-1.25, 0.4, 0.7], [1.0, -1.15, -0.9], [-0.85, -1.25, 0.75], [0, -2.7, 0], ...far];
}
