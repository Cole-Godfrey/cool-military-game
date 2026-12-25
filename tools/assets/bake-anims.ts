import fs from 'node:fs';
import { loadHuman } from './human.ts';
import { library, packClips } from './anims.ts';
import { pack } from '../../src/shared/pack.ts';
import { NBONES } from '../../src/shared/rig.ts';

const h = loadHuman(), { clips, q, p } = packClips(await library(h));
const joints = new Float32Array(NBONES * 3); h.joints.forEach((j, i) => joints.set(j.toArray(), i * 3));
const out = pack({ clips }, { joints, q, p }); fs.writeFileSync('public/assets/human.bin', out);
console.log(Object.keys(clips).length, 'clips', (out.length / 1024) | 0, 'KB', Object.entries(clips).filter(c => c[1].stride).map(([n, c]) => `${n} ${c.stride}m ${(c.stride / c.dur).toFixed(2)}m/s`).join(', '));
