import type { Battle } from '../battle.ts';

export const hydaspes: Battle = {
  id: 'hydaspes', name: 'The Hydaspes', date: 'May 326 BC', day: [5, 21], year: -326, place: 'Jhelum River, Punjab', era: 'Wars of Alexander', men: 12,
  field: {
    size: 460, geo: [32.825, 73.62, 215, 6], relief: 0.4, biome: 'india', sky: 'broken', hours: [15, 17], wind: 0.5, forest: 0.35, forestKind: ['acacia', 'mango', 'palm'], bushes: 4, rocks: 0.6,
    paint: [
      { t: 'river', pts: [[-196, -250], [-188, -120], [-200, 0], [-184, 120], [-196, 250]], w: 58, d: 2.4 }, { t: 'marsh', poly: [[-162, -40], [-138, -20], [-140, 40], [-160, 60]] }, { t: 'road', pts: [[40, -230], [30, -90], [52, 60], [34, 230]], w: 4 },
      { t: 'crop', poly: [[90, -180], [190, -170], [196, -90], [100, -84]], crop: 'stubble' }, { t: 'crop', poly: [[110, 120], [200, 110], [210, 200], [120, 206]], crop: 'wheat' }, { t: 'wood', poly: [[150, -30], [228, -50], [228, 70], [172, 60]], n: 22, kind: 'mango' }, { t: 'trees', at: [[-120, -150], [-110, 140], [80, -120], [-70, 190], [60, 180]], kind: 'acacia' },
      { t: 'house', at: [176, -196], w: 6, l: 7, h: 2.6, rot: 12, style: 'mud' }, { t: 'house', at: [190, -186], w: 5, l: 6, h: 2.6, rot: -20, style: 'mud' }, { t: 'house', at: [168, -208], w: 5, l: 8, h: 2.6, rot: 70, style: 'mud' },
    ],
  },
  sides: [
    {
      name: 'Macedon', short: 'Macedon', color: '#7a4fae', flag: 'macedon', music: 'greek',
      units: [
        { id: 'alex', name: 'Royal squadron', troop: 'companion', men: 100, x: -70, z: -96, face: 0, files: 20, leader: { name: 'Alexander', look: 'alexander', horse: 'h_pad' }, note: 'Alexander rides at the point.' },
        { id: 'koinos', name: 'Squadron of Koinos', troop: 'companion', men: 90, x: -100, z: -96, face: 0, files: 18 },
        { id: 'dahai', name: 'Dahai horse archers', troop: 'bactrian', men: 80, x: -84, z: -70, face: 0, files: 20, note: 'Allies from the steppe.' },
        { id: 'hyp', name: 'Shield bearers', troop: 'hypaspist', men: 150, x: -26, z: -84, face: 0, files: 19 },
        { id: 'phal1', name: 'Phalanx of Kleitos', troop: 'phalanx', men: 208, x: 8, z: -84, face: 0, files: 26 },
        { id: 'phal2', name: 'Phalanx of Antigenes', troop: 'phalanx', men: 208, x: 38, z: -84, face: 0, files: 26 },
        { id: 'agr', name: 'Agrianians', troop: 'agrian', men: 90, x: 0, z: -54, face: 0, files: 30, note: 'Javelins. Elephants hate them.' },
        { id: 'arch', name: 'Archers', troop: 'cretan', men: 90, x: 34, z: -54, face: 0, files: 30 },
      ],
      play: {
        who: 'Alexander, across the river by night', goal: { kind: 'rout', share: 0.75 }, time: 240,
        task: 'Break the army of Porus.',
        brief: 'You crossed upstream in a storm and caught half of Porus\'s army out of place. He has turned to meet you on hard sand. His elephants stand thirty paces apart along the front with the infantry packed between them. Your horses will not go near the elephants, and the pikes will not enjoy it either.',
        tip: 'Alexander kept the phalanx back. The cavalry broke the left wing first, then rode around behind. The javelin men went for the elephants\' drivers.',
        zone: [[-160, -190, 140, -36]],
        start: { alex: { orders: { do: 'advance' } }, koinos: { orders: { do: 'advance' } }, dahai: { orders: { do: 'skirmish' } }, hyp: { orders: { do: 'advance' } }, phal1: { orders: { do: 'advance' } }, phal2: { orders: { do: 'advance' } }, agr: { orders: { do: 'skirmish' } }, arch: { orders: { do: 'skirmish' } } },
        best: { alex: { x: -104, z: -90, orders: { do: 'charge', path: [[-116, 20], [-90, 62]] } }, koinos: { x: -130, z: -100, orders: { do: 'charge', path: [[-136, 60], [-100, 122], [-30, 130]] } }, dahai: { x: -112, z: -60, orders: { do: 'skirmish' } }, hyp: { orders: { do: 'advance', when: { on: 'time', t: 40 } } }, phal1: { orders: { do: 'advance', when: { on: 'time', t: 46 } } }, phal2: { orders: { do: 'advance', when: { on: 'time', t: 46 } } }, agr: { orders: { do: 'skirmish' } }, arch: { orders: { do: 'skirmish' } } },
      },
    },
    {
      name: 'Kingdom of Porus', short: 'Porus', color: '#d0852c', flag: 'porus', music: 'india',
      units: [
        { id: 'porus', name: 'Elephants of Porus', troop: 'elephant', men: 3, x: 0, z: 46, face: 180, files: 4, leader: { name: 'Porus', look: 'porus' }, note: 'The king is seven feet tall and on the largest elephant.', ai: [{ when: { on: 'near', d: 70 }, do: 'charge' }] },
        { id: 'el1', name: 'Left elephants', troop: 'elephant', men: 4, x: -40, z: 46, face: 180, files: 4, ai: [{ when: { on: 'near', d: 60 }, do: 'charge' }] },
        { id: 'el2', name: 'Right elephants', troop: 'elephant', men: 4, x: 40, z: 46, face: 180, files: 4, ai: [{ when: { on: 'near', d: 60 }, do: 'charge' }] },
        { id: 'el3', name: 'Far right elephants', troop: 'elephant', men: 4, x: 80, z: 46, face: 180, files: 4, ai: [{ when: { on: 'near', d: 60 }, do: 'charge' }] },
        { id: 'inf1', name: 'Left foot', troop: 'indspear', men: 150, x: -40, z: 62, face: 180, files: 30, ai: [{ when: { on: 'near', d: 34 }, do: 'advance' }] },
        { id: 'inf2', name: 'Centre foot', troop: 'indspear', men: 150, x: 0, z: 62, face: 180, files: 30, ai: [{ when: { on: 'near', d: 34 }, do: 'advance' }] },
        { id: 'inf3', name: 'Right foot', troop: 'indspear', men: 150, x: 42, z: 62, face: 180, files: 30, ai: [{ when: { on: 'near', d: 34 }, do: 'advance' }] },
        { id: 'bow1', name: 'Longbowmen', troop: 'indbow', men: 110, x: -22, z: 78, face: 180, files: 36 },
        { id: 'bow2', name: 'Hill longbowmen', troop: 'indbow', men: 110, x: 30, z: 78, face: 180, files: 36 },
        { id: 'cavl', name: 'Left horse', troop: 'indcav', men: 80, x: -92, z: 58, face: 180, files: 20, ai: [{ when: { on: 'near', d: 60 }, do: 'charge' }] },
        { id: 'cavr', name: 'Right horse', troop: 'indcav', men: 80, x: 122, z: 58, face: 180, files: 20, ai: [{ when: { on: 'unit', id: 'cavl', what: 'fights' }, do: 'charge', path: [[60, 100], [-60, 104]] }] },
      ],
      play: {
        who: 'King Porus', goal: { kind: 'kill', unit: 'alex' }, time: 240,
        task: 'Kill Alexander.',
        brief: 'Nobody has beaten this man in ten years. He is across the river with his best horse, and the rest of his army cannot join him before evening. He always leads from the front, on your left. Your infantry will not stand long against pikes in the open, but his horses have never smelled an elephant.',
        tip: 'Horses panic near elephants. Put some where he means to charge.',
        zone: [[-160, 20, 160, 170]],
        best: { el1: { x: -84, z: 40, orders: { do: 'charge', when: { on: 'near', d: 80 } } }, porus: { x: -50, orders: { do: 'charge', when: { on: 'near', d: 80 } } }, cavl: { x: -120, z: 90, orders: { do: 'charge', when: { on: 'near', d: 60 } } }, cavr: { x: -70, z: 110, orders: { do: 'charge', when: { on: 'near', d: 70 } } } },
      },
    },
  ],
  numbers: 'About 11,000 Macedonians crossed. Porus had perhaps 25,000 men and 100 to 200 elephants. Arrian counts 23,000 Indian dead, which is surely too many.',
  after: 'The Macedonian cavalry beat the Indian horse and pressed it back against its own elephants. Penned in and stung by javelins, the animals trampled friend and foe alike. Porus fought on until he was too badly wounded to continue. Asked how he wished to be treated, he said "like a king". Alexander gave him back his kingdom and more land besides.',
};
hydaspes.sides[1].play!.start = { porus: { orders: { do: 'hold' } } };
