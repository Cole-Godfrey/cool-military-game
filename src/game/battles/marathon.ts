import type { Battle } from '../battle.ts';
import { houses, props } from './kit.ts';

export const marathon: Battle = {
  id: 'marathon', name: 'Marathon', date: 'September 490 BC', day: [9, 12], year: -490, place: 'Plain of Marathon, Greece', era: 'Greek and Persian Wars', men: 11,
  field: {
    size: 420, geo: [38.118, 23.972, 62, 3.6], relief: 0.3, biome: 'greece', sky: 'clear', hours: [7, 9.5], wind: 0.5, forest: 0.32, forestKind: ['olive', 'pine', 'cypress'], bushes: 5, rocks: 2.5,
    edits: [{ t: 'level', at: [0, 10], r: 260, k: 0.8 }, { t: 'tilt', dir: 180, from: 70, to: 190, h: 9 }],
    paint: [
      { t: 'sea', edge: 'n', at: 168, wob: 12 }, { t: 'marsh', poly: [[-210, 95], [-140, 80], [-118, 130], [-132, 210], [-210, 210]] }, { t: 'marsh', poly: [[210, 60], [168, 74], [150, 130], [170, 210], [210, 210]] },
      { t: 'crop', poly: [[-60, -60], [40, -70], [60, -10], [-50, 5]], crop: 'stubble' }, { t: 'crop', poly: [[70, -90], [150, -80], [150, -20], [84, -12]], crop: 'stubble' }, { t: 'road', pts: [[-210, -70], [-90, -90], [30, -84], [210, -120]], w: 4 },
      { t: 'wood', poly: [[-210, -210], [-130, -210], [-120, -150], [-150, -120], [-210, -125]], n: 34, kind: 'olive' }, { t: 'wood', poly: [[210, -210], [120, -210], [128, -160], [160, -140], [210, -150]], n: 34, kind: 'olive' },
      { t: 'crop', poly: [[-160, -150], [-84, -140], [-88, -104], [-164, -96]], crop: 'bare' }, { t: 'crop', poly: [[-190, -40], [-116, -44], [-112, 14], [-186, 22]], crop: 'stubble' }, { t: 'crop', poly: [[60, -168], [112, -160], [106, -122], [56, -128]], crop: 'bare' },
      ...houses('greek', [-176, -100, 12, 7, 10, 3.2], [-190, -92, -78, 6, 8, 2.8], [184, -96, -14, 6, 9, 3]), { t: 'house', at: [24, -192], w: 8, l: 14, h: 5, rot: 4, style: 'temple' }, { t: 'wall', pts: [[-206, -112], [-162, -118], [-158, -84], [-170, -78]] }, { t: 'wall', pts: [[172, -110], [168, -84], [200, -80]] }, { t: 'wall', pts: [[-198, 34], [-150, 30], [-106, 26]] }, { t: 'trees', at: [[-184, -84], [-166, -90], [-198, -100], [178, -104], [194, -88], [0, -186], [48, -196], [-6, -204], [54, -180]], kind: 'cypress' }, { t: 'trees', at: [[-196, -24], [-190, 0], [-178, 30], [-140, 34], [176, -30], [186, 0], [174, 24], [190, -56]], kind: 'olive' },
      ...props('tent', [70, -186], [80, -190], [90, -185], [74, -198], [86, -200], [-40, -188], [-52, -192], [-46, -200]), ...props('campfire', [79, -180], [-48, -184]), ...props('tentround', [-112, 128], [-122, 134], [116, 126], [128, 132]), ...props('sacks', [-104, 134], [108, 134]),
      { t: 'prop', at: [-70, 156], kind: 'trireme', rot: 8 }, { t: 'prop', at: [-30, 160], kind: 'trireme', rot: -4 }, { t: 'prop', at: [12, 158], kind: 'trireme', rot: 3 }, { t: 'prop', at: [54, 161], kind: 'trireme', rot: -6 }, { t: 'prop', at: [94, 157], kind: 'trireme', rot: 5 },
    ],
  },
  sides: [
    {
      name: 'Athens and Plataea', short: 'Athens', color: '#2f62b8', flag: 'athens', music: 'greek',
      units: [
        { id: 'kall', name: 'Tribe of Aiantis', troop: 'hoplite', men: 176, x: -92, z: -52, face: 0, files: 22, leader: { name: 'Kallimachos', look: 'spartanking' }, orders: { do: 'advance' }, note: 'The polemarch leads the right.' },
        { id: 'right', name: 'Right-wing tribes', troop: 'hoplite', men: 160, x: -64, z: -52, face: 0, files: 20, orders: { do: 'advance' } },
        { id: 'antiochis', name: 'Antiochis', troop: 'thinhoplite', men: 104, x: -22, z: -52, face: 0, files: 26, orders: { do: 'advance' }, note: 'Aristides commands here.' },
        { id: 'leontis', name: 'Leontis', troop: 'thinhoplite', men: 104, x: 8, z: -52, face: 0, files: 26, orders: { do: 'advance' }, note: 'Themistocles stands in this line.' },
        { id: 'left', name: 'Left-wing tribes', troop: 'hoplite', men: 160, x: 46, z: -52, face: 0, files: 20, orders: { do: 'advance' } },
        { id: 'plataea', name: 'Plataeans', troop: 'hoplite', men: 144, x: 76, z: -52, face: 0, files: 18, orders: { do: 'advance' }, note: 'A thousand allies, every man their town could send.' },
      ],
      play: {
        who: 'Miltiades and the Athenian army', goal: { kind: 'rout', share: 0.8 }, time: 210,
        task: 'Break the Persian army on the beach.',
        brief: 'The Persians have landed 26 miles from Athens. Their best troops, the Persians and the Saka, hold the middle of the line. The wings are conscripts from across the empire. Their archers can empty a sky at two hundred paces, so every second spent walking costs you men. Their cavalry is away. It will not stay away.',
        tip: 'The Greeks ran the last stretch to get under the arrows. They also thinned the middle and put their weight on the wings.',
        zone: [[-150, -130, 150, -30]],
        start: { kall: { x: -80, z: -56, files: 34, orders: { do: 'hold' } }, right: { x: -50, z: -56, files: 32, orders: { do: 'hold' } }, antiochis: { x: -20, z: -56, files: 26, orders: { do: 'hold' } }, leontis: { x: 6, z: -56, files: 26, orders: { do: 'hold' } }, left: { x: 34, z: -56, files: 32, orders: { do: 'hold' } }, plataea: { x: 64, z: -56, files: 30, orders: { do: 'hold' } } },
        best: { kall: { x: -90, z: -46, files: 24, orders: { do: 'charge' } }, right: { x: -58, z: -46, files: 24, orders: { do: 'charge' } }, antiochis: { x: -20, z: -50, files: 32, orders: { do: 'advance' } }, leontis: { x: 16, z: -50, files: 32, orders: { do: 'advance' } }, left: { x: 52, z: -46, files: 24, orders: { do: 'charge' } }, plataea: { x: 84, z: -46, files: 22, orders: { do: 'charge' } } },
      },
    },
    {
      name: 'Persian expedition', short: 'Persia', color: '#b8453a', flag: 'persia', music: 'persia',
      units: [
        { id: 'saka', name: 'Saka', troop: 'sparabara', men: 170, x: -16, z: 62, face: 180, files: 34, ai: [{ when: { on: 'near', d: 40 }, do: 'charge' }] },
        { id: 'pers', name: 'Persian guard', troop: 'immortal', men: 170, x: 20, z: 62, face: 180, files: 34, leader: { name: 'Artaphernes', look: 'darius' }, ai: [{ when: { on: 'near', d: 40 }, do: 'charge' }] },
        { id: 'lwing', name: 'Ionian levies', troop: 'levy', men: 200, x: -72, z: 62, face: 180, files: 34, ai: [{ when: { on: 'near', d: 30 }, do: 'advance' }] },
        { id: 'rwing', name: 'Phrygian levies', troop: 'levy', men: 200, x: 74, z: 62, face: 180, files: 34, ai: [{ when: { on: 'near', d: 30 }, do: 'advance' }] },
        { id: 'archl', name: 'Archers of Susa', troop: 'persarcher', men: 150, x: -42, z: 76, face: 180, files: 40 },
        { id: 'archr', name: 'Archers of Babylon', troop: 'persarcher', men: 150, x: 44, z: 76, face: 180, files: 40 },
        { id: 'horse', name: 'Persian cavalry', troop: 'perscav', men: 60, x: 120, z: 150, face: 200, arrive: 75, hidden: true, ai: [{ when: { on: 'start' }, do: 'charge' }] },
      ],
      play: {
        who: 'Datis and Artaphernes', goal: { kind: 'rout', share: 0.7 }, time: 210,
        task: 'Destroy the Athenian line.',
        brief: 'You have held this beach for a week while the Greeks sat in the hills and watched. In the night your horse began to board the ships for Athens. At dawn the Greeks came down in a long line, and now they are running at you. Your archers will get a few volleys. The Persians and the Saka will stand. The levies on the wings would rather be at home.',
        tip: 'Their middle is thin. Break it fast, and keep something behind each wing for whatever comes round. The cavalry is on its way back from the ships.',
        zone: [[-150, 36, 150, 140]],
        start: { saka: { x: -16, z: 110 }, pers: { x: 20, z: 110 }, lwing: { x: -52, z: 110 }, rwing: { x: 56, z: 110 }, archl: { x: -30, z: 128 }, archr: { x: 30, z: 128 } },
        best: { saka: { x: -14, z: 62, orders: { do: 'charge', when: { on: 'near', d: 45 } } }, pers: { x: 20, z: 62, orders: { do: 'charge', when: { on: 'near', d: 45 } } }, lwing: { x: -72, z: 74, files: 24, orders: { do: 'hold' } }, rwing: { x: 74, z: 74, files: 24, orders: { do: 'hold' } }, archl: { x: -46, z: 56, files: 50, orders: { do: 'skirmish' } }, archr: { x: 50, z: 56, files: 50, orders: { do: 'skirmish' } }, horse: { orders: { do: 'charge' } } },
      },
    },
  ],
  numbers: 'About 10,000 Greeks against perhaps 25,000 Persians. Herodotus gives 192 Athenian and 6,400 Persian dead.',
  after: 'Miltiades stretched his line to match the Persian front and left the centre only a few ranks deep. The hoplites crossed the last stretch at a run. The Persian centre broke through, but both Greek wings won, turned inward and crushed it from the sides. The survivors were chased to the ships, and seven of those were taken.',
};
