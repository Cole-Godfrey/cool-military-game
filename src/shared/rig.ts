// bones shared by every human figure. order matters: parents come before children.
export const BONES = [
  'pelvis', 'spine', 'chest', 'neck', 'head',
  'clavL', 'uarmL', 'farmL', 'handL',
  'clavR', 'uarmR', 'farmR', 'handR',
  'thighL', 'shinL', 'footL',
  'thighR', 'shinR', 'footR',
  'weapon', 'off', 'extra',
] as const;
export type BoneName = (typeof BONES)[number];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<BoneName, number>;
export const NBONES = BONES.length;

export const PARENT: Int8Array = Int8Array.from([
  -1, 0, 1, 2, 3,
  2, 5, 6, 7,
  2, 9, 10, 11,
  0, 13, 14,
  0, 16, 17,
  12, 8, 2,
]);

// bones driven by the upper-body clip. they are stored relative to the pelvis so any
// upper clip can play on top of any set of legs.
export const UPPER = new Set<number>([
  B.spine, B.chest, B.neck, B.head, B.clavL, B.uarmL, B.farmL, B.handL,
  B.clavR, B.uarmR, B.farmR, B.handR, B.weapon, B.off, B.extra,
]);

export const HBONES = [
  'body', 'chest', 'neck1', 'neck2', 'head',
  'fUL', 'fLL', 'fCL', 'fHL', 'fUR', 'fLR', 'fCR', 'fHR',
  'hUL', 'hLL', 'hCL', 'hHL', 'hUR', 'hLR', 'hCR', 'hHR',
  'tail1', 'tail2', 'saddle',
] as const;

export const EBONES = [
  'body', 'chest', 'neck', 'head', 'trunk1', 'trunk2', 'trunk3', 'trunk4', 'earL', 'earR', 'tail1', 'tail2',
  'fUL', 'fLL', 'fFL', 'fUR', 'fLR', 'fFR', 'hUL', 'hLL', 'hFL', 'hUR', 'hLR', 'hFR',
] as const;
