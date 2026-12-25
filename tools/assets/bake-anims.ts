import { loadHuman } from './human.ts';
import { library, packClips } from './anims.ts';
import { save } from '../squeeze.ts';
import { NBONES } from '../../src/shared/rig.ts';

const h = loadHuman(), { clips, q, p } = packClips(await library(h));
const joints = new Float32Array(NBONES * 3); h.joints.forEach((j, i) => joints.set(j.toArray(), i * 3));
const size = save('public/assets/human.bin', { clips }, { joints, q, p }, { q: (joints.length / 3) * 4, p: joints.length });
console.log(Object.keys(clips).length, 'clips', (size / 1024) | 0, 'KB', Object.entries(clips).filter(c => c[1].stride).map(([n, c]) => `${n} ${c.stride}m ${(c.stride / c.dur).toFixed(2)}m/s`).join(', '));
