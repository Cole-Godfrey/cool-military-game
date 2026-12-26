import type { Battle } from '../battle.ts';
import { advance, at, charge, hold, mine, near, once, plan, props, shaped, skirmish, start, theirs } from './kit.ts';

export const thermopylae: Battle = {
  id: 'thermopylae', name: 'Thermopylae', date: 'August 480 BC', day: [8, 20], year: -480, place: 'The Hot Gates, Greece', era: 'Greek and Persian Wars', men: 8,
  field: {
    size: 400, geo: [38.796, 22.536, 275, 3], relief: 0.15, biome: 'greece', sky: 'hot', hours: [14.5, 18.9], skies: [{ h: 14.5, sky: 'hot' }, { h: 17.6, sky: 'gold' }, { h: 18.9, sky: 'dusk', k: 0.8 }], wind: 0.6, forest: 0.3, forestKind: ['pine', 'olive'], bushes: 5, rocks: 6, climb: 0.45,
    edits: [{ t: 'level', at: [0, 0], r: 280, k: 0.95 }, { t: 'cliff', pts: [[104, 210], [92, 130], [64, 74], [28, 34], [20, -8], [44, -56], [74, -120], [96, -210]], h: 52, w: 30 }, { t: 'hill', at: [30, -92], r: 24, h: 8 }],
    paint: [
      { t: 'sea', edge: 'e', at: 24, wob: 4 }, { t: 'road', pts: [[10, -210], [5, -110], [-10, -46], [-15, -19], [-17, 8], [-10, 40], [8, 90], [24, 210]], w: 5 }, { t: 'wall', pts: [[-25, -20], [-14, -19], [6, -21]], gaps: [[-15, -19, 4]] },
      { t: 'prop', at: [-14, -128], kind: 'tent', rot: 10 }, { t: 'prop', at: [-4, -136], kind: 'tent', rot: -14 }, { t: 'prop', at: [24, -140], kind: 'tent', rot: 20 }, { t: 'prop', at: [38, -128], kind: 'tent', rot: 70 }, { t: 'prop', at: [16, -122], kind: 'campfire' }, { t: 'prop', at: [44, -146], kind: 'cart', rot: 40 },
      { t: 'trees', at: [[52, -150], [60, -132], [66, 118], [74, 150]], kind: 'pine' }, { t: 'trees', at: [[-20, 160], [30, 176]], kind: 'olive' },
    ],
  },
  sides: [
    {
      name: 'The Greek allies', short: 'Greeks', color: '#a8362e', flag: 'sparta', music: 'greek',
      units: [
        mine('leo', 'Lakedaimonians', 'spartan', 125, -18, 4, 28, { leader: { name: 'Leonidas', look: 'spartanking' }, note: 'Three hundred Spartiates with their neighbours and servants.' }),
        mine('thes', 'Thespians', 'hoplite', 90, 6, -30, 24, { note: 'Every hoplite their town had.' }),
        mine('tegea', 'Tegea and Mantinea', 'hoplite', 125, -10, -40, 25),
        mine('ark', 'Arkadians', 'hoplite', 120, 12, -60, 24),
        mine('kor', 'Corinthians', 'hoplite', 75, -14, -70, 19),
        mine('theb', 'Thebans', 'theban', 50, 16, -84, 17, { note: 'Their city leans towards Persia. These ones came anyway.' }),
      ],
      play: {
        who: 'Leonidas of Sparta', goal: { kind: 'hold', zone: [-20, -2, 22], t: 260 }, time: 262,
        task: 'Hold the narrows until nightfall.',
        brief: 'The road south runs between a cliff and the sea. At the middle gate it is barely wide enough for thirty men, and an old wall crosses it. Xerxes will send his Medes first, then the Kissians, then the Immortals. The Greek fleet needs the day.',
        tip: 'Numbers count for nothing where the pass is narrow. Out in the wide part they count for everything. Keep fresh men behind the front, ready for when it gives.',
        zone: [[-32, -150, 60, -46], [-32, -46, 10, 66]],
        start: { leo: plan(hold(), -16, 58, 32), thes: plan(hold(), -14, 47, 28), tegea: plan(hold(), -16, 34, 32), ark: plan(hold(), -8, -60, 24), kor: plan(hold(), -14, -84, 19), theb: plan(hold(), 10, -90, 17) },
        best: { leo: plan(hold(), -18, 4, 28), tegea: plan(advance(once('leo', 'breaks')), -17, -8, 27), thes: plan(advance(once('leo', 'breaks')), -16, -28, 25), ark: plan(advance(once('tegea', 'breaks')), -14, -44, 25), kor: plan(advance(once('tegea', 'breaks')), -14, -60, 19), theb: plan(advance(once('tegea', 'breaks')), 6, -60, 17) },
      },
    },
    {
      name: 'The army of Xerxes', short: 'Persia', color: '#7d3f9c', flag: 'persia', music: 'persia',
      units: [
        theirs('medes', 'Medes', 'sparabara', 220, 8, 92, 34, advance(at(3))),
        theirs('kiss', 'Kissians', 'levy', 230, 14, 122, 34, advance(once('medes', 'breaks')), advance(at(75))),
        theirs('imm', 'Immortals', 'immortal', 260, 18, 152, 34, { leader: { name: 'Hydarnes', look: 'darius' }, note: 'Ten thousand of the king\'s own. The dead are replaced by morning.' }, advance(once('kiss', 'breaks')), advance(at(150))),
        theirs('bow1', 'Archers of Susa', 'persarcher', 120, 34, 134, 30, advance(at(8), [10, 58])),
        theirs('bow2', 'Archers of Ecbatana', 'persarcher', 120, -4, 140, 34, advance(at(80), [-8, 58])),
        theirs('path', 'Men on the goat path', 'immortal', 90, 24, -186, 18, { face: 0, arrive: 185, hidden: true, fixed: true, note: 'A local man has shown them a way over the mountain.' }, charge(start)),
      ],
      play: {
        who: 'Xerxes, on his golden throne', goal: { kind: 'take', zone: [-20, -2, 22], t: 260 }, time: 262,
        task: 'Clear the pass before nightfall.',
        brief: 'A few thousand Greeks are combing their hair in a gap by the sea. You waited four days for them to leave. Your army drinks rivers dry and it is stuck behind them. A man called Ephialtes says there is a path over the mountain and he will show it to a small force for money. They will come down behind the wall late in the day.',
        tip: 'Do not feed the pass one regiment at a time and stop. Shoot first, then send the next wave before the last has broken.',
        zone: [[-30, 70, 88, 190]],
        start: { medes: plan(hold()), kiss: plan(hold()), imm: plan(hold()), bow1: plan(hold()), bow2: plan(hold()), path: plan(charge()) },
        best: { medes: plan(advance(at(26)), 4, 96, 30), kiss: plan(advance(at(76)), 10, 122, 30), imm: plan(advance(at(120)), 12, 148, 28), bow1: plan(advance(start, [-14, 60]), -8, 80, 34), bow2: plan(advance(start, [12, 60]), 26, 80, 30), path: plan(charge()) },
      },
    },
  ],
  numbers: 'About 7,000 Greeks held the pass against an army of perhaps 100,000 to 200,000. Some 4,000 Greeks fell. Herodotus claims 20,000 Persian dead.',
  after: 'The pass held for two days. On the third the Immortals came down behind it by the goat path. Leonidas sent most of the allies home and stayed with his Spartans, the Thespians and the Thebans. They fought in front of the wall, then on a small hill, until none were left. A month later the Persian fleet was destroyed at Salamis.',
};

export const leuctra: Battle = {
  id: 'leuctra', name: 'Leuctra', date: '6 July 371 BC', day: [7, 6], year: -371, place: 'Boeotia, Greece', era: 'Wars of the Greek Cities', men: 8,
  field: {
    size: 420, geo: [38.265, 23.174, 180, 4], relief: 0.35, biome: 'greece', sky: 'bright', hours: [15, 17], wind: 0.4, forest: 0.3, forestKind: ['olive', 'cypress', 'oak'], bushes: 4, rocks: 1.6,
    edits: [{ t: 'level', at: [0, 10], r: 210, k: 0.7 }, { t: 'tilt', dir: 0, from: 90, to: 200, h: 7 }, { t: 'tilt', dir: 180, from: 100, to: 200, h: 6 }],
    paint: [
      { t: 'crop', poly: [[-150, -60], [-60, -70], [-50, 40], [-160, 50]], crop: 'stubble' }, { t: 'crop', poly: [[-40, -72], [120, -64], [130, 30], [-34, 42]], crop: 'stubble' }, { t: 'road', pts: [[-60, -210], [-44, -60], [-52, 60], [-20, 210]], w: 4 },
      { t: 'wood', poly: [[160, -120], [210, -130], [210, -10], [170, -20]], n: 26, kind: 'olive' }, { t: 'wood', poly: [[-210, 60], [-168, 70], [-170, 150], [-210, 160]], n: 24, kind: 'olive' },
      { t: 'breastwork', pts: [[-90, 168], [-30, 158], [50, 158], [110, 170]], gaps: [[0, 158, 6]], style: 'earth' }, { t: 'prop', at: [-40, 176], kind: 'tent', rot: 8 }, { t: 'prop', at: [-24, 184], kind: 'tent', rot: -12 }, { t: 'prop', at: [20, 178], kind: 'tent', rot: 4 }, { t: 'prop', at: [40, 186], kind: 'tent', rot: 20 }, { t: 'prop', at: [66, 178], kind: 'tent', rot: -6 },
      { t: 'house', at: [-132, -132], w: 6, l: 8, h: 2.8, rot: 14, style: 'greek' }, { t: 'house', at: [-120, -146], w: 5, l: 7, h: 2.8, rot: -30, style: 'greek' }, { t: 'trees', at: [[-140, -120], [-112, -128], [100, -120], [140, 90]], kind: 'olive' },
    ],
  },
  sides: [
    {
      name: 'Thebes and Boeotia', short: 'Thebes', color: '#2f5fae', flag: 'thebes', music: 'greek',
      units: [
        mine('sb', 'Sacred Band', 'sacred', 60, 60, -52, 20, { leader: { name: 'Pelopidas', look: 'theban' }, note: 'A hundred and fifty pairs of lovers. Nobody has beaten them.' }),
        mine('col1', 'Theban column, front', 'theban', 200, 30, -60, 34),
        mine('col2', 'Theban column, rear', 'theban', 200, -8, -60, 34),
        mine('boe1', 'Thebans of the villages', 'hoplite', 120, -44, -60, 24),
        mine('boe2', 'Tanagra and Koroneia', 'hoplite', 120, -72, -60, 24),
        mine('boe3', 'Orchomenos and Thespiai', 'hoplite', 110, -100, -60, 22, { note: 'They would rather be somewhere else.' }),
        mine('cav', 'Boeotian horse', 'greekhorse', 90, 80, -30, 22),
        mine('ham', 'Light foot', 'psiloi', 80, 0, -34, 27),
      ],
      play: {
        who: 'Epaminondas of Thebes', goal: { kind: 'kill', unit: 'king' }, time: 210,
        task: 'Kill King Kleombrotos.',
        brief: 'Nobody alive has seen a Spartan army lose in open battle. King Kleombrotos stands on their right, in front of your left, with the only men who matter. The allies filling the rest of his line have been bullied into coming. You are outnumbered.',
        tip: 'Epaminondas put fifty ranks on his left, straight at the king, and told the rest to hang back.',
        zone: [[-150, -150, 150, -24]],
        start: { sb: plan(hold(), -110, -84, 20), col1: plan(advance(), 66, -60, 34), col2: plan(advance(), 30, -60, 34), boe1: plan(advance(), -2, -60, 24), boe2: plan(advance(), -28, -60, 24), boe3: plan(advance(), -54, -60, 22), cav: plan(hold(), 106, -60, 22), ham: plan(hold(), 0, -34, 27) },
        best: { sb: plan(charge(at(14)), 92, -46, 12), col1: plan(advance(start), 68, -56, 16), col2: plan(advance(at(5)), 68, -92, 16), boe1: plan(hold(), 26, -92, 20), boe2: plan(hold(), -4, -112, 20), boe3: plan(hold(), -34, -130, 20), cav: plan(charge(), 66, -28, 22), ham: plan(skirmish(), 0, -44, 27) },
      },
    },
    {
      name: 'Sparta and allies', short: 'Sparta', color: '#b03a30', flag: 'sparta', music: 'greek',
      units: [
        theirs('king', 'The king\'s Spartiates', 'spartan', 115, 68, 52, 23, { leader: { name: 'Kleombrotos', look: 'spartanking' }, note: 'Seven hundred full citizens. Sparta has few more.' }, advance(near(74)), advance(at(26))),
        theirs('lak1', 'Lakedaimonians', 'perioikoi', 140, 40, 54, 24, advance(once('king', 'moves'))),
        theirs('lak2', 'Perioikoi', 'perioikoi', 140, 12, 54, 24, advance(once('king', 'moves'))),
        theirs('all1', 'Corinthians', 'hoplite', 140, -18, 56, 28, advance(at(44))),
        theirs('all2', 'Arkadians', 'hoplite', 140, -50, 56, 28, advance(at(50))),
        theirs('all3', 'Achaians', 'hoplite', 140, -82, 56, 28, advance(at(56))),
        theirs('ecav', 'Spartan horse', 'greekhorse', 60, 46, 30, 20, { note: 'Rich men lend the horses. Others ride them.' }, charge(near(70)), charge(at(12))),
        theirs('pelt', 'Hired peltasts', 'psiloi', 80, -40, 34, 27, skirmish(at(4))),
      ],
      play: {
        who: 'King Kleombrotos', goal: { kind: 'rout', share: 0.7 }, rules: [{ kind: 'keep', unit: 'king' }], time: 220,
        task: 'Break the Theban army and stay alive.',
        brief: 'The Thebans have packed their whole left into one enormous block and pointed it at you. Their right hangs back as if it were shy. Your line is longer than theirs by half. Your allies will fight if somebody shows them where.',
        tip: 'A deep column has soft sides. Hold its front and get someone around it.',
        zone: [[-150, 24, 150, 146]],
        start: { king: plan(hold()), lak1: plan(hold()), lak2: plan(hold()), all1: plan(hold()), all2: plan(hold()), all3: plan(hold()), ecav: plan(hold()), pelt: plan(hold()) },
        best: { king: plan(hold(), 70, 86, 23), lak1: plan(charge(once('king', 'fights'), [104, 10]), 104, 60, 20), lak2: plan(hold(), 42, 80, 24), all1: plan(charge(at(12)), 14, 54, 28), all2: plan(charge(at(12)), -20, 54, 28), all3: plan(charge(at(12), [-20, -100], [40, -96]), -56, 54, 28), ecav: plan(charge(once('king', 'fights'), [110, -40], [84, -70]), 130, 60, 15), pelt: plan(skirmish(), 60, 34, 27) },
      },
    },
  ],
  numbers: 'About 7,000 Thebans and Boeotians against 11,000 under Sparta. A thousand Lakedaimonians fell, 400 of them full citizens, along with the king.',
  after: 'The Theban horse drove the Spartan cavalry back into its own infantry, and the deep column struck before the line had closed up. Kleombrotos was cut down early. The allies on the other wing barely fought at all and seemed relieved. Sparta never led Greece again. The trophy still stands in the field.',
};

export const gaugamela: Battle = {
  id: 'gaugamela', name: 'Gaugamela', date: '1 October 331 BC', day: [10, 1], year: -331, place: 'Near Erbil, Iraq', era: 'Wars of Alexander', men: 35,
  field: {
    size: 520, geo: [36.56, 43.44, 150, 9], relief: 0.12, biome: 'levant', sky: 'bright', hours: [14.3, 17.2], skies: [{ h: 14.3, sky: 'bright' }, { h: 15.9, sky: 'bright' }, { h: 17.2, sky: 'gold' }], wind: 0.7, weather: 'dust', forest: 0.03, bushes: 1.6, rocks: 0.8,
    edits: [{ t: 'level', at: [0, 20], r: 300, k: 0.8 }, { t: 'tilt', dir: 180, from: 150, to: 260, h: 10 }],
    paint: [
      { t: 'crop', poly: [[-90, 26], [110, 20], [120, 60], [-96, 64]], crop: 'bare' }, { t: 'road', pts: [[-40, -260], [-10, -90], [6, 40], [30, 260]], w: 5 }, { t: 'rough', poly: [[-240, -60], [-190, -70], [-184, 40], [-236, 60]] }, { t: 'rough', poly: [[190, 60], [236, 40], [240, 150], [196, 140]] },
      { t: 'prop', at: [-150, -214], kind: 'tent', rot: 10 }, { t: 'prop', at: [-130, -222], kind: 'tent', rot: -20 }, { t: 'prop', at: [-112, -210], kind: 'tentb', rot: 6 }, { t: 'prop', at: [40, 226], kind: 'otag', rot: 180 }, { t: 'prop', at: [64, 234], kind: 'pavilion', rot: 160 }, { t: 'prop', at: [14, 236], kind: 'pavilion', rot: 200 },
    ],
  },
  sides: [
    {
      name: 'Macedon', short: 'Macedon', color: '#7a4fae', flag: 'macedon', music: 'greek',
      units: [
        mine('alex', 'Royal squadron', 'companion', 110, -70, -84, 20, { leader: { name: 'Alexander', look: 'alexander', horse: 'h_pad' }, note: 'He always leads the charge himself.' }),
        mine('phil', 'Companions of Philotas', 'companion', 90, -104, -84, 18),
        mine('hyp', 'Shield bearers', 'hypaspist', 110, -40, -78, 19),
        mine('ph1', 'Phalanx of Koinos', 'phalanx', 160, -12, -78, 20),
        mine('ph2', 'Phalanx of Perdikkas', 'phalanx', 160, 12, -78, 20),
        mine('ph3', 'Phalanx of Krateros', 'phalanx', 160, 36, -78, 20),
        mine('thess', 'Thessalian horse', 'thessalian', 110, 76, -80, 22, { note: 'Parmenion holds the left with these.' }),
        mine('greek', 'Greek allied horse', 'greekhorse', 70, 110, -80, 18),
        mine('agr', 'Agrianians', 'agrian', 80, -60, -56, 27, { note: 'Mountain men. Javelins at close range.' }),
        mine('arch', 'Archers', 'cretan', 70, -20, -56, 24),
        mine('res', 'Second line', 'hoplite', 160, 6, -124, 32, { note: 'Greek hoplites, told to face about if the horse get behind.' }),
      ],
      play: {
        who: 'Alexander', goal: { kind: 'kill', unit: 'darius', flight: true }, time: 220,
        task: 'Kill Darius or make him run.',
        brief: 'Darius has had the ground levelled. His line runs past both ends of yours, with armoured horse on each wing. He sits in the middle behind his guard, in plain view. If he goes, the whole empire goes with him. If you try to match his front, you will be a thread.',
        tip: 'Pull their left wing outwards with your right. When a gap opens near the middle, ride into it.',
        zone: [[-190, -190, 190, -40]],
        start: { alex: plan(hold()), phil: plan(hold()), hyp: plan(advance()), ph1: plan(advance()), ph2: plan(advance()), ph3: plan(advance()), thess: plan(hold()), greek: plan(hold()), agr: plan(skirmish()), arch: plan(skirmish()), res: plan(hold()) },
        best: { alex: plan(charge(at(52), [-46, 24]), -60, -96, 14), phil: plan(charge(at(8), [-150, 10]), -136, -84, 18), hyp: plan(advance(at(6)), -28, -70, 19), ph1: plan(advance(at(6)), -4, -70, 20), ph2: plan(advance(at(6)), 20, -70, 20), ph3: plan(advance(at(6)), 44, -70, 20), thess: plan(hold(), 86, -96, 22), greek: plan(hold(), 118, -112, 18), agr: plan(skirmish(), -104, -50, 27), arch: plan(skirmish(), -30, -46, 24), res: plan(advance(at(60)), 60, -124, 32) },
      },
    },
    {
      name: 'The Great King', short: 'Persia', color: '#b8453a', flag: 'persia', music: 'persia',
      units: [
        theirs('darius', 'Royal Kinsmen', 'kinsmen', 60, 0, 74, 15, { leader: { name: 'Darius', look: 'darius' } }, charge(near(26))),
        theirs('apple', 'Apple Bearers', 'immortal', 130, 0, 54, 26, { note: 'The king\'s bodyguard, with golden apples on their spear butts.' }, advance(near(36))),
        theirs('merc', 'Greek mercenaries', 'scythed', 120, 34, 54, 24, advance(near(50))),
        theirs('shield', 'Shield bearers', 'sparabara', 150, -36, 54, 30, advance(near(40))),
        theirs('lev1', 'Babylonian levies', 'levy', 210, -40, 92, 35, advance(near(40))),
        theirs('lev2', 'Syrian levies', 'levy', 210, 46, 92, 35, advance(near(40))),
        theirs('bessus', 'Bactrians of Bessos', 'bactrian', 130, -106, 59, 26, charge(near(90)), charge(at(16))),
        theirs('saka', 'Saka horse archers', 'horsearcher', 80, -150, 52, 20, skirmish(at(4))),
        theirs('maz', 'Cavalry of Mazaios', 'perscav', 150, 112, 58, 30, charge(at(20))),
        theirs('arm', 'Armenian horse', 'perscav', 100, 156, 58, 20, charge(at(30), [150, -90], [80, -130])),
      ],
      play: {
        who: 'Darius, King of Kings', goal: { kind: 'rout', share: 0.6 }, rules: [{ kind: 'keep', unit: 'darius' }], time: 270,
        task: 'Break the Macedonians. Do not get caught.',
        brief: 'You offered him half the empire and he turned it down. This time there are no hills or rivers in the way. You have the horsemen of twenty nations, and he has a pike block with thin sides. He will come straight for you, because he always does.',
        tip: 'He needs a gap to ride through. Do not give him one. Beat his weaker wing and come in behind the pikes.',
        zone: [[-200, 30, 200, 190]],
        start: { darius: plan(hold()), apple: plan(hold()), merc: plan(hold()), shield: plan(hold()), lev1: plan(hold()), lev2: plan(hold()), bessus: plan(hold()), saka: plan(hold()), maz: plan(hold()), arm: plan(hold()) },
        best: { darius: plan(hold(), 0, 182, 15), apple: plan(hold(), -20, 140, 26), merc: plan(hold(), 12, 140, 24), shield: plan(hold(), -54, 130, 30), lev1: plan(charge(at(80)), -22, 110, 35), lev2: plan(charge(at(80)), 26, 110, 35), bessus: plan(charge(near(60)), -110, 90, 26), saka: plan(skirmish(), -150, 50, 20), maz: plan(charge(), 110, 44, 30), arm: plan(charge(), 150, 44, 20) },
      },
    },
  ],
  numbers: 'Alexander had 47,000 men. Modern guesses for Darius run from 50,000 to 120,000. Macedonian dead were in the hundreds.',
  after: 'Alexander slid his army to the right until the Persian left stretched to follow. A gap opened, he turned his wedge into it and rode straight at the king. Darius fled. The left wing under Parmenion was nearly swamped before word came. Within a year Alexander held Babylon, Susa and Persepolis, and Darius had been murdered by his own cavalry commander.',
};

export const cannae: Battle = {
  id: 'cannae', name: 'Cannae', date: '2 August 216 BC', day: [8, 2], year: -216, place: 'Apulia, Italy', era: 'Second Punic War', men: 45,
  field: {
    size: 460, geo: [41.306, 16.133, 10, 7], relief: 0.2, biome: 'italy', sky: 'hot', hours: [8.5, 10.5], wind: 0.8, weather: 'dust', forest: 0.12, forestKind: ['poplar', 'olive', 'oak'], bushes: 2, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 0], r: 250, k: 0.8 }],
    paint: [
      { t: 'river', pts: [[176, -240], [168, -120], [184, -20], [170, 90], [186, 240]], w: 22, d: 1.6 }, { t: 'crop', poly: [[-170, -110], [-40, -120], [-30, 0], [-180, 10]], crop: 'stubble' }, { t: 'crop', poly: [[-20, -118], [130, -100], [140, 40], [-10, 30]], crop: 'stubble' }, { t: 'crop', poly: [[-120, 60], [60, 50], [70, 150], [-130, 160]], crop: 'bare' },
      { t: 'road', pts: [[-230, 30], [-80, 38], [60, 46], [156, 60]], w: 4 }, { t: 'wood', poly: [[196, -140], [226, -150], [226, 40], [206, 30]], n: 34, kind: 'poplar' }, { t: 'trees', at: [[150, -170], [154, -60], [150, 120], [-190, -150], [-200, 120]], kind: 'poplar' },
      { t: 'house', at: [-196, 176], w: 8, l: 12, h: 3, rot: 12, style: 'roman' }, { t: 'house', at: [-180, 192], w: 5, l: 7, h: 2.6, rot: -40, style: 'roman' },
    ],
  },
  sides: [
    {
      name: 'Carthage', short: 'Carthage', color: '#6d3f8c', flag: 'carthage', banners: { gaul1: 'gaul', gaul2: 'gaul', num: 'numidia' }, music: 'persia',
      units: [
        mine('iber', 'Iberians', 'iberian', 140, 0, -52, 28, { leader: { name: 'Hannibal', look: 'hannibal' }, note: 'White tunics edged with purple. Hannibal stands among them.' }),
        mine('gaul1', 'Gauls of the Boii', 'gaul', 125, 34, -52, 25), mine('gaul2', 'Gauls of the Insubres', 'gaul', 125, -34, -52, 25),
        mine('lib1', 'Libyan veterans', 'libyan', 130, 68, -56, 22, { note: 'They wear mail taken from dead Romans.' }), mine('lib2', 'Libyphoenicians', 'libyan', 130, -68, -56, 22),
        mine('has', 'Heavy horse of Hasdrubal', 'heavycav', 130, 116, -50, 26), mine('num', 'Numidians', 'numidian', 100, -122, -50, 25, { note: 'No bridles. They ride by the neck strap.' }),
        mine('sling', 'Balearic slingers', 'slinger', 80, 0, -26, 40),
      ],
      play: {
        who: 'Hannibal', goal: { kind: 'rout', share: 0.8 }, time: 270,
        task: 'Destroy the Roman army.',
        brief: 'Rome has sent the biggest army in its history, packed so deep it can only go forward. You have half as many foot and better horse. The legions will drive straight at your centre, and your centre will not hold them forever.',
        tip: 'Let the middle bend and it becomes a sack. The Libyans on either side close it. The horse ties the knot.',
        zone: [[-160, -160, 150, -20]],
        start: { iber: plan(advance(), 0, -56, 28), gaul1: plan(advance(), 90, -56, 25), gaul2: plan(advance(), -90, -56, 25), lib1: plan(advance(), 34, -56, 26), lib2: plan(advance(), -34, -56, 26), has: plan(hold(), 128, -96, 26), num: plan(hold(), -132, -96, 25), sling: plan(hold(), 0, -110, 40) },
        best: { iber: plan(hold(), 0, -46, 24), gaul1: plan(hold(), 28, -54, 18), gaul2: plan(hold(), -28, -54, 18), lib1: plan(charge(once('gaul1', 'fights'), [66, 0]), 62, -96, 16), lib2: plan(charge(once('gaul2', 'fights'), [-66, 0]), -62, -96, 16), has: plan(charge(start, [120, 60], [60, 110]), 116, -50, 26), num: plan(charge(at(4)), -122, -50, 25), sling: plan(skirmish(), 0, -28, 40) },
      },
    },
    {
      name: 'Rome', short: 'Rome', color: '#a8322c', flag: 'rome', music: 'rome',
      units: [
        theirs('vel', 'Velites', 'veles', 130, 0, 30, 44, skirmish(at(2))),
        theirs('h1', 'Hastati, left', 'hastatus', 170, 28, 58, 26, advance(at(5))), theirs('h2', 'Hastati, right', 'hastatus', 170, -28, 58, 26, advance(at(5)), { leader: { name: 'Aemilius Paullus', look: 'legate' } }),
        theirs('p1', 'Principes, left', 'princeps', 170, 28, 76, 26, advance(at(8))), theirs('p2', 'Principes, right', 'princeps', 170, -28, 76, 26, advance(at(8))),
        theirs('t1', 'Triarii, left', 'triarius', 100, 28, 96, 25, advance(at(16))), theirs('t2', 'Triarii, right', 'triarius', 100, -28, 96, 25, advance(at(16))),
        theirs('cavr', 'Roman horse', 'eques', 60, 116, 54, 20, { note: 'Senators\' sons.' }, charge(at(6))), theirs('cavl', 'Allied horse', 'eques', 95, -122, 54, 24, charge(at(10))),
      ],
      play: {
        who: 'Consul Gaius Terentius Varro', goal: { kind: 'rout', share: 0.7 }, time: 250,
        task: 'Smash the army of Hannibal.',
        brief: 'You have more infantry than anyone has ever put on one field. He has more horse than you, and it is better. You command today. Your colleague commanded yesterday and would not fight. The Gauls in the centre always break. It is what stands next to them that should worry you.',
        tip: 'Use the numbers. A block cannot turn. Keep the triarii back to meet whatever comes around the sides, and spare a legion for each wing.',
        zone: [[-160, 24, 150, 170]],
        start: { vel: plan(hold()), h1: plan(advance()), h2: plan(advance()), p1: plan(advance()), p2: plan(advance()), t1: plan(advance()), t2: plan(advance()), cavr: plan(hold()), cavl: plan(hold()) },
        best: { vel: plan(skirmish()), h1: plan(advance(), 24, 58, 30), h2: plan(advance(), -24, 58, 30), p1: plan(advance(), 66, 62, 24), p2: plan(advance(), -66, 62, 24), t1: plan(hold(), 104, 70, 20), t2: plan(hold(), -104, 70, 20), cavr: plan(hold(), 128, 96, 20), cavl: plan(hold(), -132, 96, 24) },
      },
    },
  ],
  numbers: 'About 86,000 Romans against 50,000 under Hannibal. Polybius counts 70,000 Roman dead, Livy 48,000. Hannibal lost around 6,000, most of them Gauls.',
  after: 'The Gauls and Iberians fell back step by step until the Roman mass had pushed itself into a pocket. The Libyans turned inwards from both sides. Hasdrubal\'s cavalry, done with the Roman horse, rode around and hit the rear. The killing went on until dark. Officers have been trying to repeat it ever since.',
};

export const zama: Battle = {
  id: 'zama', name: 'Zama', date: '19 October 202 BC', day: [10, 19], year: -202, place: 'North of Siliana, Tunisia', era: 'Second Punic War', men: 35,
  field: {
    size: 440, geo: [36.3, 9.45, 200, 5], relief: 0.25, biome: 'greece', sky: 'clear', hours: [9, 11.5], wind: 0.4, forest: 0.08, forestKind: ['olive', 'pine'], bushes: 4, rocks: 1.4,
    edits: [{ t: 'level', at: [0, 0], r: 230, k: 0.8 }],
    paint: [{ t: 'crop', poly: [[-90, -20], [60, -26], [70, 30], [-96, 36]], crop: 'bare' }, { t: 'road', pts: [[-220, 100], [-90, 118], [60, 104], [220, 130]], w: 4 }, { t: 'trees', at: [[-170, -140], [-160, -120], [168, -150], [180, 60], [-184, 70]], kind: 'olive' }, { t: 'rough', poly: [[150, -40], [208, -50], [210, 40], [160, 36]] }, { t: 'house', at: [-180, 170], w: 7, l: 9, h: 2.8, rot: 20, style: 'roman' }],
  },
  sides: [
    {
      name: 'Rome', short: 'Rome', color: '#a8322c', flag: 'rome', banners: { masi: 'numidia' }, music: 'rome',
      units: [
        ...[-52, 0, 52].flatMap((x, i) => [mine('h' + (i + 1), ['Hastati, right', 'Hastati, centre', 'Hastati, left'][i], 'hastatus', 90, x, -50, 18), mine('p' + (i + 1), ['Principes, right', 'Principes, centre', 'Principes, left'][i], 'princeps', 90, x + 26, -70, 18, i === 1 ? { leader: { name: 'Scipio', look: 'legate' } } : {})]),
        mine('t1', 'Triarii, right', 'triarius', 60, -34, -96, 20), mine('t2', 'Triarii, left', 'triarius', 60, 34, -96, 20),
        mine('vel', 'Velites', 'veles', 90, 0, -30, 45, { note: 'Their javelins and trumpets are for the elephants.' }),
        mine('lael', 'Roman horse of Laelius', 'eques', 80, 116, -60, 20), mine('masi', 'Numidians of Masinissa', 'numidian', 130, -122, -60, 26, { note: 'They changed sides, and brought the best light horse in Africa.' }),
      ],
      play: {
        who: 'Publius Cornelius Scipio', goal: { kind: 'rout', share: 0.75 }, time: 250,
        task: 'Break the army of Hannibal.',
        brief: 'Hannibal has eighty elephants and he will start with them. Behind them come three lines of foot, and the last are the men who crossed the Alps with him. A Roman army normally stands like a chequerboard with its gaps covered. Think about what an elephant will do to that.',
        tip: 'Elephants run where there is room. Line the maniples up behind each other and leave streets between them.',
        zone: [[-160, -160, 160, -20]],
        start: { h1: plan(hold()), h2: plan(hold()), h3: plan(hold()), p1: plan(hold()), p2: plan(hold()), p3: plan(hold(), 66), t1: plan(hold()), t2: plan(hold()), vel: plan(hold()), lael: plan(hold()), masi: plan(hold()) },
        best: { h1: plan(advance(at(46)), -52, -56, 18), p1: plan(advance(at(50)), -52, -76, 18), h2: plan(advance(at(46)), 0, -56, 18), p2: plan(advance(at(50)), 0, -76, 18), h3: plan(advance(at(46)), 52, -56, 18), p3: plan(advance(at(50)), 52, -76, 18), t1: plan(advance(at(80)), -52, -98, 18), t2: plan(advance(at(80)), 52, -98, 18), vel: plan(skirmish(), 0, -28, 45), lael: plan(charge(at(10)), 116, -56, 20), masi: plan(charge(at(6)), -122, -56, 26) },
      },
    },
    {
      name: 'Carthage', short: 'Carthage', color: '#6d3f8c', flag: 'carthage', banners: { merc2: 'gaul', num: 'numidia' }, music: 'persia',
      units: [
        theirs('el1', 'First elephants', 'elephantpunic', 4, -58, 40, 4, charge(at(5), [-26, -110])), theirs('el2', 'Second elephants', 'elephantpunic', 4, -20, 40, 4, charge(at(5), [-26, -110])), theirs('el3', 'Third elephants', 'elephantpunic', 4, 20, 40, 4, charge(at(5), [26, -110])), theirs('el4', 'Fourth elephants', 'elephantpunic', 4, 58, 40, 4, charge(at(5), [26, -110])),
        theirs('merc1', 'Ligurian mercenaries', 'iberian', 110, -28, 60, 28, advance(at(24))), theirs('merc2', 'Gallic mercenaries', 'gaul', 110, 28, 60, 28, advance(at(24))),
        theirs('cit1', 'Carthaginian citizens', 'libyan', 110, -30, 84, 28, advance(at(50))), theirs('cit2', 'Libyan levy', 'libyan', 110, 30, 84, 28, advance(at(50))),
        theirs('vet', 'Veterans of Italy', 'libyan', 200, 0, 124, 50, { leader: { name: 'Hannibal', look: 'hannibal' }, note: 'Sixteen years in Italy and never beaten there.' }, advance(near(40)), advance(at(100))),
        theirs('num', 'Numidian allies', 'numidian', 70, -116, 60, 20, charge(at(10))), theirs('pun', 'Carthaginian horse', 'eques', 70, 116, 60, 20, charge(at(10))),
      ],
      play: {
        who: 'Hannibal', goal: { kind: 'rout', share: 0.75 }, time: 250,
        task: 'Break the army of Scipio.',
        brief: 'You were called home to save the city. For the first time in your life the enemy has better cavalry than you. You have eighty elephants, half of them barely trained, and one line of men you would trust with anything.',
        tip: 'You will lose the wings whatever you do. Make it take a long time, and win in the middle before the horsemen come back.',
        zone: [[-160, 24, 160, 170]],
        start: { el1: plan(hold()), el2: plan(hold()), el3: plan(hold()), el4: plan(hold()), merc1: plan(hold()), merc2: plan(hold()), cit1: plan(hold()), cit2: plan(hold()), vet: plan(hold()), num: plan(hold()), pun: plan(hold()) },
        best: { el1: plan(charge(), -52, 40, 4), el2: plan(charge(), -10, 40, 4), el3: plan(charge(), 10, 40, 4), el4: plan(charge(), 52, 40, 4), merc1: plan(advance(at(6)), -34, 58, 28), merc2: plan(advance(at(6)), 34, 58, 28), cit1: plan(advance(at(16)), -34, 78, 28), cit2: plan(advance(at(16)), 34, 78, 28), vet: plan(advance(at(34)), 0, 100, 50), num: plan(hold(), -124, 140, 20), pun: plan(hold(), 124, 140, 20) },
      },
    },
  ],
  numbers: 'Around 30,000 Romans and Numidians against 40,000 and 80 elephants. Polybius gives 20,000 Carthaginian dead and 1,500 Roman.',
  after: 'Trumpets scared some elephants back into their own horse, and most of the rest ran harmlessly down the lanes Scipio had left. The infantry fought to a standstill line by line. Then Masinissa and Laelius returned from the chase and hit Hannibal\'s veterans from behind. Carthage gave up its fleet, its elephants and its empire.',
};

export const jingxing: Battle = {
  id: 'jingxing', name: 'Jingxing', date: 'November 205 BC', day: [11, 14], year: -205, place: 'Jingxing Pass, Hebei, China', era: 'Chu and Han', men: 40,
  field: {
    size: 440, geo: [38.07, 114.1, 90, 4], relief: 0.3, biome: 'autumn', sky: 'dawn', hours: [7.2, 9.5], skies: [{ h: 7.2, sky: 'dawn', k: 1.35 }, { h: 8, sky: 'dawn', k: 1.1 }, { h: 9.5, sky: 'clear' }], wind: 0.5, forest: 0.4, forestKind: ['autumn', 'pine', 'oak'], bushes: 4, rocks: 2,
    edits: [{ t: 'level', at: [0, 0], r: 230, k: 0.8 }, { t: 'ridge', pts: [[150, -90], [164, 20], [150, 120]], w: 60, h: 16 }, { t: 'hill', at: [0, 160], r: 90, h: 6, flat: 0.6 }],
    paint: [
      { t: 'river', pts: [[-230, -152], [-110, -146], [0, -152], [120, -146], [230, -156]], w: 24, d: 2.2 }, { t: 'road', pts: [[4, -138], [-6, -60], [4, 40], [0, 128]], w: 5 }, { t: 'road', pts: [[150, -128], [166, -60], [164, 60], [128, 142], [68, 168]], w: 9 }, { t: 'wood', poly: [[112, -100], [206, -110], [210, 130], [128, 126], [118, 20]], n: 34, kind: 'pine' }, { t: 'wood', poly: [[-210, 10], [-164, 0], [-160, 120], [-210, 130]], n: 26, kind: 'autumn' },
      { t: 'stakes', pts: [[-66, 200], [-66, 134], [0, 126], [66, 134], [66, 200]], style: 'palisade', gaps: [[0, 126, 9], [66, 168, 6], [-66, 168, 6]] },
      ...[[-40, 156], [-24, 168], [-44, 178], [26, 160], [42, 172], [24, 184], [-20, 190]].map(([x, z], i) => ({ t: 'prop' as const, at: [x, z] as [number, number], kind: 'tentb', rot: i * 37 })), { t: 'prop', at: [0, 176], kind: 'silktent', rot: 90 }, { t: 'prop', at: [10, 150], kind: 'campfire' }, { t: 'prop', at: [-12, 146], kind: 'cart', rot: 30 },
      { t: 'crop', poly: [[-120, -60], [-20, -70], [-24, 30], [-130, 40]], crop: 'stubble' }, { t: 'crop', poly: [[20, -70], [96, -64], [90, 40], [22, 34]], crop: 'stubble' },
    ],
  },
  sides: [
    {
      name: 'Han', short: 'Han', color: '#b0342b', flag: 'han', music: 'china',
      units: [
        mine('xin', 'Vanguard of Han Xin', 'hanspear', 140, 0, -70, 28, { leader: { name: 'Han Xin', look: 'hanxin' }, note: 'New recruits, mostly. He has not told them the plan.' }),
        mine('h2', 'Spearmen of Wei', 'hanspear', 140, 34, -74, 28), mine('h3', 'Spearmen of Dai', 'hanspear', 140, -34, -74, 28),
        mine('x1', 'Crossbows of Guanzhong', 'hancross', 90, 20, -96, 30), mine('x2', 'Crossbows of Wei', 'hancross', 90, -20, -96, 30),
        mine('cav', 'Two thousand riders', 'hancav', 110, 0, -116, 22, { note: 'Each man carries a red Han flag.' }),
      ],
      play: {
        who: 'Han Xin', goal: { kind: 'take', zone: [0, 162, 24], t: 230 }, time: 232,
        task: 'Capture the Zhao camp.',
        brief: 'Zhao holds the mouth of the pass with a walled camp and far more men than you. They will not be pushed out of it. But they are proud, they think you are a fool, and your back is to a river. Every manual says never to do that. They have read the manuals.',
        tip: 'When they come out to finish you off, who is left in the camp? The wooded hills on the left reach almost to its gate.',
        zone: [[-140, -134, 200, -40]],
        start: { xin: plan(advance()), h2: plan(advance()), h3: plan(advance()), x1: plan(advance()), x2: plan(advance()), cav: plan(hold()) },
        best: { xin: plan(hold(), 0, -96, 34), h2: plan(hold(), 36, -100, 26), h3: plan(hold(), -36, -100, 26), x1: plan(hold(), 24, -122, 40), x2: plan(hold(), -24, -122, 40), cav: plan(charge(at(30), [166, -40], [164, 60], [128, 142], [68, 168], [10, 164]), 156, -97, 8) },
      },
    },
    {
      name: 'Zhao', short: 'Zhao', color: '#2f6a58', flag: 'zhao', music: 'china',
      units: [
        theirs('z1', 'Zhao foot, left', 'zhao', 170, -40, 104, 34, advance(at(12))), theirs('z2', 'Zhao foot, centre', 'zhao', 170, 0, 100, 34, { leader: { name: 'Chen Yu', look: 'hanxin' }, note: 'He says a just army needs no tricks.' }, advance(at(12))), theirs('z3', 'Zhao foot, right', 'zhao', 170, 40, 104, 34, advance(at(12))),
        theirs('z4', 'Second line', 'zhao', 170, 0, 118, 42, advance(at(26))), theirs('zx1', 'Crossbows of Handan', 'zhaocross', 100, -56, 118, 26, advance(at(16))), theirs('zx2', 'Crossbows of Julu', 'zhaocross', 100, 56, 118, 26, advance(at(16))),
        theirs('zcav', 'Zhao horse', 'hancav', 90, -96, 104, 18, charge(at(20))), theirs('guard', 'Camp guard', 'zhao', 30, 0, 148, 10, { note: 'Left behind. Nobody expects trouble here.' }),
      ],
      play: {
        who: 'Chen Yu, Lord of Cheng\'an', goal: { kind: 'rout', share: 0.75 }, rules: [], time: 220,
        task: 'Drive the Han army into the river.',
        brief: 'Your adviser wanted to cut the road behind them and let them starve. You said a just army fights in the open. Now the enemy has drawn up with a river at his back, where no man can run. Your soldiers are laughing. Men who cannot run fight very hard.',
        tip: 'Do not all go in through the same door. Let the crossbows work first, then hit one end of the line.',
        zone: [[-150, 60, 110, 190]],
        start: { z1: plan(hold()), z2: plan(hold()), z3: plan(hold()), z4: plan(hold()), zx1: plan(hold()), zx2: plan(hold()), zcav: plan(hold()), guard: plan(hold()) },
        best: { z1: plan(advance(at(18)), -44, 66, 30), z2: plan(advance(at(18)), 0, 66, 30), z3: plan(advance(at(18)), 44, 66, 30), z4: plan(advance(at(34)), -40, 88, 34), zx1: plan(advance(), -30, 62, 40), zx2: plan(advance(), 30, 62, 40), zcav: plan(charge(at(50), [-110, -60]), -104, 70, 18), guard: plan(hold(), 0, 150, 10) },
      },
    },
  ],
  numbers: 'Sima Qian gives Han Xin 30,000 men and Zhao 200,000. The second figure is certainly inflated, but Han was badly outnumbered.',
  after: 'Han Xin marched out, fought a little and fled to his men by the river. The Zhao army poured out of the camp to finish him. While it struggled with men who had nowhere to run, two thousand riders slipped in through the empty gates and planted red flags along the walls. Zhao turned, saw them and fell apart. "Back to the river" is still the Chinese phrase for a last stand.',
};

export const alesia: Battle = {
  id: 'alesia', name: 'Alesia', date: 'September 52 BC', day: [9, 26], year: -52, place: 'Alise-Sainte-Reine, France', era: 'Gallic War', men: 45,
  field: {
    size: 440, geo: [47.537, 4.485, 270, 5], relief: 0.3, biome: 'meadow', earthy: true, sky: 'gusty', hours: [13.5, 17.6], skies: [{ h: 13.5, sky: 'gusty' }, { h: 16, sky: 'gusty' }, { h: 17.3, sky: 'gold' }], wind: 0.6, forest: 0.45, forestKind: ['oak', 'beech'], bushes: 2, rocks: 0.8,
    edits: [{ t: 'level', at: [0, 20], r: 240, k: 0.85 }, { t: 'hill', at: [0, -200], r: 110, h: 24, flat: 0.45 }, { t: 'hill', at: [170, 60], r: 80, h: 14 }, { t: 'cut', pts: [[-190, 50], [0, 52], [190, 46]], w: 4.5, d: 1.6 }, { t: 'cut', pts: [[-190, -56], [0, -58], [190, -52]], w: 4.5, d: 1.6 }],
    paint: [
      { t: 'breastwork', pts: [[-190, 42], [0, 44], [190, 38]], gaps: [[-70, 43, 7], [70, 42, 7]], style: 'earth' }, { t: 'stakes', pts: [[-190, 60], [0, 62], [190, 56]], gaps: [[-70, 61, 9], [70, 60, 9]] }, { t: 'breastwork', pts: [[190, -44], [0, -50], [-190, -48]], gaps: [[-40, -49, 6], [100, -47, 6]], style: 'earth' }, { t: 'stakes', pts: [[190, -62], [0, -68], [-190, -66]], gaps: [[-40, -67, 8], [100, -65, 8]] },
      ...[-120, -60, 0, 60, 120].map(x => ({ t: 'prop' as const, at: [x, 34] as [number, number], kind: 'crates', rot: x })), ...[[-90, 0], [-74, 8], [-104, 8], [30, -2], [46, 6], [16, 6], [120, 4], [134, -4]].map(([x, z], i) => ({ t: 'prop' as const, at: [x, z] as [number, number], kind: 'tent', rot: i % 2 ? 90 : 0 })), { t: 'prop', at: [-30, 2], kind: 'leathertent', rot: 270 },
      { t: 'house', at: [-20, -196], w: 7, l: 9, h: 2.2, rot: 20, style: 'hut' }, { t: 'house', at: [14, -204], w: 6, l: 6, h: 2, rot: 0, style: 'hut' }, { t: 'house', at: [36, -194], w: 6, l: 8, h: 2.2, rot: -30, style: 'hut' }, { t: 'wall', pts: [[80, -168], [30, -156], [-30, -156], [-80, -168]], gaps: [[0, -156, 8]] }, { t: 'crop', poly: [[-160, 90], [-40, 84], [-30, 170], [-150, 180]], crop: 'stubble' },
    ],
  },
  sides: [
    {
      name: 'Caesar\'s legions', short: 'Rome', color: '#a8322c', flag: 'legion', banners: { x: 'legion:X', l7: 'legion:VII', l9: 'legion:IX', l11: 'legion:XI', l12: 'legion:XII', l13: 'legion:XIII', germ: 'germania', aux: 'rome' }, music: 'rome',
      units: [
        mine('x', 'Tenth Legion', 'legion52', 100, 0, -4, 25, { leader: { name: 'Caesar', look: 'legate' }, note: 'He wears a red cloak so everyone can see where he is.' }),
        mine('l7', 'Seventh Legion', 'legion52', 95, -90, 30, 32), mine('l9', 'Ninth Legion', 'legion52', 95, 0, 30, 32), mine('l11', 'Eleventh Legion', 'legion52', 95, 90, 28, 32),
        mine('l12', 'Twelfth Legion', 'legion52', 95, -60, -36, 32, { face: 180 }), mine('l13', 'Thirteenth Legion', 'legion52', 95, 60, -36, 32, { face: 180 }),
        mine('germ', 'German horse', 'gaulcav', 110, -120, -4, 22, { note: 'They cost a fortune. They are worth it.' }), mine('aux', 'Cretan archers', 'cretan', 70, 40, 4, 35), mine('scor', 'Scorpions', 'scorpion', 12, 0, 20, 4),
      ],
      play: {
        who: 'Gaius Julius Caesar', goal: { kind: 'hold', zone: [0, -4, 40], t: 230 }, time: 232,
        task: 'Hold the camp between the two lines.',
        brief: 'You are besieging Vercingetorix on the hill behind you, and the whole of Gaul is besieging you from the plain in front. You have dug two lines facing opposite ways and now you must hold both. The relief army is coming tonight. So is everyone from the hill.',
        tip: 'Keep something mounted in hand. The Gauls broke when horsemen appeared behind them.',
        zone: [[-170, -42, 170, 38]],
        start: { x: plan(hold()), l7: plan(hold(), -120, 0, 24), l9: plan(hold(), -60, 0, 24), l11: plan(hold(), 60, 0, 24), l12: plan(hold(), 120, 0, 24, 180), l13: plan(hold(), 0, -30, 24, 180), germ: plan(hold(), -90, 20, 22), aux: plan(hold(), 30, 20, 35), scor: plan(hold(), 0, 24, 4) },
        best: { x: plan(advance(once('l11', 'breaks')), 40, 6, 25), l7: plan(hold(), -84, 34, 30), l9: plan(hold(), -8, 36, 34), l11: plan(hold(), 72, 33, 34), l12: plan(hold(), -44, -41, 34, 180), l13: plan(hold(), 68, -39, 40, 180), germ: plan(charge(at(70), [-70, 80], [-30, 110]), -76, 8, 11), aux: plan(hold(), 30, 26, 35), scor: plan(hold(), 0, 22, 4) },
      },
    },
    {
      name: 'The tribes of Gaul', short: 'Gaul', color: '#3c7a4a', flag: 'gaul', music: 'tribe',
      units: [
        theirs('r1', 'Bellovaci', 'gaul', 160, -84, 116, 32, advance(at(8))), theirs('r2', 'Aedui', 'gaul', 160, -28, 120, 32, advance(at(12))), theirs('r3', 'Sequani', 'gaul', 160, 28, 120, 32, advance(at(8))), theirs('r4', 'Lemovices', 'gaul', 150, 84, 114, 30, advance(at(16))),
        theirs('rn', 'Nobles of the relief army', 'gaulnoble', 100, 60, 146, 25, { leader: { name: 'Vercassivellaunus', look: 'gaulnoble' } }, charge(at(70))), theirs('rc', 'Gallic horse', 'gaulcav', 90, -140, 124, 18, charge(at(40))), theirs('rs', 'Slingers', 'slinger', 80, 0, 100, 40, advance(at(3), [0, 84])),
        theirs('v1', 'Arverni of the hill', 'gaul', 140, -44, -116, 28, { face: 0 }, advance(at(26))), theirs('v2', 'Mandubii of the hill', 'gaul', 140, 40, -116, 28, { face: 0 }, advance(at(36))), theirs('ver', 'Household of Vercingetorix', 'gaulnoble', 80, 0, -134, 20, { face: 0, leader: { name: 'Vercingetorix', look: 'gaulnoble' }, note: 'He has six days of food left.' }, charge(at(60))),
      ],
      play: {
        who: 'Vercingetorix', goal: { kind: 'take', zone: [0, -4, 40], t: 230 }, time: 232,
        task: 'Break into the Roman camp and hold it.',
        brief: 'Eighty thousand men and thirty days of grain, and the grain is gone. Now fires are burning across the plain: every tribe in Gaul has come. The Romans are caught between two walls of their own making. If both armies strike together, they cannot be everywhere.',
        tip: 'There are gates in both lines. Hit them in the same place at the same time from both sides.',
        zone: [[-170, 84, 170, 190], [-90, -180, 90, -90]],
        start: { r1: plan(hold()), r2: plan(hold()), r3: plan(hold()), r4: plan(hold()), rn: plan(hold()), rc: plan(hold()), rs: plan(hold()), v1: plan(hold()), v2: plan(hold()), ver: plan(hold()) },
        best: { r1: plan(advance(), -70, 100, 24), r2: plan(advance(), -20, 100, 30), r3: plan(charge(), 30, 100, 30), r4: plan(charge(), 72, 98, 24), rn: plan(charge(at(14)), 72, 124, 20), rc: plan(charge(at(50), [70, 60], [40, 0]), 110, 130, 12), rs: plan(advance(start, [20, 82]), 20, 88, 40), v1: plan(charge(), -40, -96, 20), v2: plan(charge(), 60, -98, 28), ver: plan(charge(at(10)), 88, -110, 16) },
      },
    },
  ],
  numbers: 'Caesar had about 60,000 men. He claims 80,000 inside the town and nearly 250,000 in the relief army, a number historians do not believe.',
  after: 'The last attack struck where a hill stopped the Romans from closing their ring. Caesar rode along the line in his red cloak, feeding in reserves, and sent cavalry out around the back. The relief army panicked and scattered. Next day Vercingetorix put on his best armour, rode to Caesar\'s chair and laid his weapons at his feet. He was strangled in Rome six years later.',
};

export const teutoburg: Battle = {
  id: 'teutoburg', name: 'Teutoburg Forest', date: 'September AD 9', day: [9, 11], year: 9, place: 'Kalkriese, Germany', era: 'Early Roman Empire', men: 18,
  field: {
    size: 460, geo: [52.408, 8.129, 350, 4], relief: 0.4, biome: 'forest', sky: 'storm', hours: [11, 14], skies: [{ h: 11, sky: 'storm', k: 1.35 }], wind: 0.9, weather: 'rain', forest: 0.7, forestKind: ['beech', 'oak'], bushes: 5, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 40], r: 250, k: 0.7 }, { t: 'tilt', dir: 180, from: 24, to: 150, h: 17 }],
    paint: [
      { t: 'road', pts: [[-230, 34], [-120, 26], [-20, 34], [90, 24], [230, 32]], w: 7 }, { t: 'marsh', poly: [[-230, 66], [-90, 60], [40, 66], [230, 58], [230, 230], [-230, 230]] }, { t: 'mud', poly: [[-230, 44], [0, 48], [230, 42], [230, 58], [40, 66], [-90, 60], [-230, 66]] },
      { t: 'wood', poly: [[-230, -16], [-120, -24], [0, -14], [110, -26], [230, -16], [230, -230], [-230, -230]], n: 42, kind: 'beech' }, { t: 'breastwork', pts: [[96, -6], [40, 2], [-20, 0], [-80, -8]], gaps: [[60, 0, 6], [10, 1, 6], [-50, -3, 6]], style: 'grass' }, { t: 'trees', at: [[-150, 90], [-60, 104], [70, 96], [160, 90], [20, 130], [-110, 150]], kind: 'birch' },
      { t: 'prop', at: [-40, 40], kind: 'cart', rot: 88 }, { t: 'prop', at: [-52, 28], kind: 'sackcart', rot: 95 }, { t: 'prop', at: [44, 38], kind: 'cart', rot: 80 },
    ],
  },
  sides: [
    {
      name: 'The Germanic tribes', short: 'Tribes', color: '#4a7a4c', flag: 'germania', music: 'tribe',
      units: [
        mine('arm', 'Warband of Arminius', 'cherusci', 100, 0, -60, 20, { leader: { name: 'Arminius', look: 'arminius' }, note: 'A Roman knight, until this week.' }),
        mine('ch1', 'Cherusci', 'cherusci', 130, 60, -56, 26), mine('ch2', 'Men of Segimer', 'cherusci', 130, -60, -56, 26),
        mine('bru', 'Bructeri', 'german', 130, 120, -58, 26), mine('mar', 'Marsi', 'german', 130, -120, -58, 26), mine('chat', 'Chatti', 'german', 120, 0, -96, 30),
        mine('jav', 'Young men with javelins', 'german', 80, 0, -30, 40),
      ],
      play: {
        who: 'Arminius', goal: { kind: 'rout', share: 0.75 }, time: 230,
        task: 'Destroy the legions before they get through.',
        brief: 'Three legions are strung out along a woodland track, heading left. They think you are guiding them. On your side is a wooded hill and a turf wall your people built this month. On the other side is bog. It is raining, their shields are soaked, and Varus still trusts you.',
        tip: 'If the head of the column gets clear, the rest will follow it. Stop the front, then hit everywhere at once.',
        zone: [[-180, -150, 180, -8]],
        start: { arm: plan(hold()), ch1: plan(hold()), ch2: plan(hold()), bru: plan(hold()), mar: plan(hold()), chat: plan(hold()), jav: plan(hold()) },
        best: { arm: plan(charge(at(9)), 20, -26, 20), ch1: plan(charge(at(9)), 72, -30, 26), ch2: plan(charge(at(9)), -34, -28, 26), bru: plan(charge(at(3), [150, 24]), 132, -36, 26), mar: plan(charge(at(9)), -92, -36, 26), chat: plan(charge(at(16)), 110, -60, 30), jav: plan(advance(), 0, -12, 40) },
      },
    },
    {
      name: 'Legions of Varus', short: 'Rome', color: '#a8322c', flag: 'legion', banners: { l17: 'legion:XVII', l18: 'legion:XVIII', l19: 'legion:XIX', aux: 'rome' }, music: 'rome',
      units: [
        theirs('cav', 'Cavalry scouts', 'eques', 40, 118, 28, 8, { face: 90 }, hold(at(1), [206, 32])), theirs('l17', 'Seventeenth Legion', 'legion', 110, 84, 27, 8, { face: 90 }, advance(at(1), [200, 32])), theirs('l18', 'Eighteenth Legion', 'legion', 110, 30, 32, 8, { face: 90, leader: { name: 'Varus', look: 'legate' } }, advance(at(1), [200, 32])),
        theirs('l19', 'Nineteenth Legion', 'legion', 110, -50, 32, 8, { face: 90 }, advance(at(1), [200, 32])), theirs('aux', 'Gallic auxiliaries', 'auxilia', 100, -104, 27, 8, { face: 90 }, advance(at(1), [200, 32])), theirs('rear', 'Rearguard', 'legion', 90, -156, 31, 8, { face: 90 }, advance(at(1), [200, 32])),
      ],
      play: {
        who: 'Publius Quinctilius Varus', goal: { kind: 'exit', edge: 'w', share: 0.42 }, time: 200,
        task: 'Get four men in ten out along the track to the left.',
        brief: 'Arminius promised this was a short cut. The track is a river of mud, the baggage is stuck, and there is a freshly built wall in the trees on the hill. Open ground lies ahead, to your left as the enemy sees it. You cannot save everyone.',
        tip: 'Somebody has to stand and face the hill so the others can walk.',
        zone: [[-190, 18, 150, 58]],
        start: { cav: plan(hold()), l17: plan(hold()), l18: plan(hold()), l19: plan(hold()), aux: plan(hold()), rear: plan(hold()) },
        best: { cav: plan(charge(start, [206, 36], [222, 36]), 146, 40, 5, 90), l17: plan(hold(start, [222, 38]), 120, 44, 6, 90), l18: plan(hold(start, [222, 40]), 80, 46, 6, 90), l19: plan(advance(), 44, 26, 30, 180), aux: plan(hold(start, [222, 42]), 36, 48, 6, 90), rear: plan(advance(), 90, 22, 26, 180) },
      },
    },
  ],
  numbers: 'Three legions and their auxiliaries, 15,000 to 20,000 people. Almost nobody got home. The numbers 17, 18 and 19 were never given to a legion again.',
  after: 'The running fight lasted three days in wind and rain. Varus fell on his sword. Six years later a Roman army found the place, with bones lying in heaps and skulls nailed to trees. Augustus is said to have banged his head on the door and shouted "Varus, give me back my legions". The Rhine stayed the border.',
};

export const watling: Battle = {
  id: 'watling', name: 'Watling Street', date: 'Summer AD 61', day: [7, 28], year: 61, place: 'The English Midlands', era: 'Early Roman Empire', men: 15,
  field: {
    size: 420, geo: [52.56, -1.52, 120, 4], relief: 0.4, biome: 'green', sky: 'cumulus', hours: [10.5, 13], wind: 0.5, forest: 0.6, forestKind: ['oak', 'beech'], bushes: 2, rocks: 0.4,
    edits: [{ t: 'level', at: [0, 60], r: 200, k: 0.7 }, { t: 'tilt', dir: 180, from: 10, to: 150, h: 13 }, { t: 'ridge', pts: [[92, -210], [84, -100], [110, -10]], w: 60, h: 11 }, { t: 'ridge', pts: [[-92, -210], [-84, -100], [-110, -10]], w: 60, h: 11 }],
    paint: [
      { t: 'wood', poly: [[62, -210], [58, -100], [76, -24], [130, -6], [210, -20], [210, -210]], n: 40 }, { t: 'wood', poly: [[-62, -210], [-58, -100], [-76, -24], [-130, -6], [-210, -20], [-210, -210]], n: 40 }, { t: 'wood', poly: [[-66, -210], [66, -210], [62, -126], [0, -118], [-62, -126]], n: 40 },
      { t: 'road', pts: [[210, 80], [90, 92], [-60, 86], [-210, 100]], w: 6 }, { t: 'wagons', pts: [[-150, 172], [-60, 182], [60, 182], [150, 170]], gaps: [[-24, 182, 6], [40, 182, 6]] }, { t: 'crop', poly: [[-140, 20], [-30, 14], [-26, 70], [-150, 76]], crop: 'wheat' },
    ],
  },
  sides: [
    {
      name: 'Rome', short: 'Rome', color: '#a8322c', flag: 'legion', banners: { l1: 'legion:XIV', l2: 'legion:XIV', l3: 'legion:XX', l4: 'legion:XX', a1: 'rome', a2: 'rome' }, music: 'rome',
      units: [
        mine('l1', 'First Cohort', 'legion', 100, 0, -20, 25, { leader: { name: 'Suetonius', look: 'legate' } }), mine('l2', 'Fourteenth Legion', 'legion', 100, 34, -20, 25), mine('l3', 'Twentieth Legion', 'legion', 100, -34, -20, 25), mine('l4', 'Veterans of the Twentieth', 'legion', 90, 0, -60, 23),
        mine('a1', 'Batavians', 'auxilia', 85, 70, -20, 22), mine('a2', 'Thracian foot', 'auxilia', 85, -70, -20, 22), mine('c1', 'Gallic horse', 'eques', 50, 104, -12, 13), mine('c2', 'Spanish horse', 'eques', 50, -104, -12, 13),
      ],
      play: {
        who: 'Gaius Suetonius Paulinus', goal: { kind: 'rout', share: 0.75 }, time: 220,
        task: 'Break Boudica\'s host.',
        brief: 'Colchester, London and St Albans are ash. You have one legion and a bit. Boudica has every angry family in Britain, so sure of winning that they parked their wagons behind the line to watch. In the open they will simply flow around you.',
        tip: 'A narrow valley with woods at the back has only one way in. Throw everything at thirty paces, then go down the hill at them.',
        zone: [[-130, -112, 130, 40]],
        start: { l1: plan(advance(), 0, 20, 25), l2: plan(advance(), 40, 20, 25), l3: plan(advance(), -40, 20, 25), l4: plan(hold(), 0, -20, 23), a1: plan(advance(), 82, 20, 22), a2: plan(advance(), -82, 20, 22), c1: plan(advance(), 116, 16, 13), c2: plan(advance(), -116, 16, 13) },
        best: { l1: plan(shaped(charge(at(84)), 'wedge'), 0, -70, 22), l2: plan(charge(at(84)), 27, -70, 22), l3: plan(charge(at(84)), -27, -70, 22), l4: plan(charge(at(96)), 0, -94, 30), a1: plan(charge(at(88)), 48, -84, 14), a2: plan(charge(at(88)), -48, -84, 14), c1: plan(charge(at(100)), 24, -110, 13), c2: plan(charge(at(100)), -24, -110, 13) },
      },
    },
    {
      name: 'The British tribes', short: 'Britons', color: '#3f6a9a', flag: 'iceni', music: 'tribe',
      units: [
        theirs('b1', 'Iceni of the coast', 'briton', 200, -34, 104, 40, charge(at(6))), theirs('b2', 'Iceni of the fens', 'briton', 200, 34, 104, 40, charge(at(6))), theirs('b3', 'Trinovantes', 'briton', 200, -84, 110, 40, charge(at(9))), theirs('b4', 'Men of Camulodunum', 'briton', 200, 84, 110, 40, charge(at(9))), theirs('b5', 'Farmers and boys', 'briton', 200, -40, 136, 44, advance(at(14))), theirs('b6', 'Latecomers', 'briton', 200, 44, 136, 44, advance(at(14))),
        theirs('boud', 'Boudica\'s household', 'briton', 90, 0, 124, 22, { leader: { name: 'Boudica', look: 'boudica' }, note: 'She has told them to win or die.' }, charge(at(10))), theirs('ch', 'Noble horsemen', 'gaulcav', 70, 0, 84, 24, charge(at(4))),
      ],
      play: {
        who: 'Boudica, Queen of the Iceni', goal: { kind: 'rout', share: 0.75 }, time: 230,
        task: 'Wipe out the legion.',
        brief: 'They flogged you and worse, and called it tax. Three Roman towns have already burned for it. One legion is left between you and an island without Romans, and it is standing in a gap in the woods with its back to the trees. You have ten times as many people, and half of them have a proper weapon.',
        tip: 'Do not send everyone down the same funnel. Men can walk through trees.',
        zone: [[-190, 56, 190, 160]],
        start: { b1: plan(hold()), b2: plan(hold()), b3: plan(hold()), b4: plan(hold()), b5: plan(hold()), b6: plan(hold()), boud: plan(hold()), ch: plan(hold()) },
        best: { b1: plan(advance(at(6)), -26, 84, 40), b2: plan(advance(at(6)), 26, 84, 40), b3: plan(charge(start, [-110, -40], [-60, -90]), -110, 80, 26), b4: plan(charge(start, [110, -40], [60, -90]), 110, 80, 26), b5: plan(charge(at(16)), -30, 110, 40), b6: plan(charge(at(16)), 30, 110, 40), boud: plan(charge(at(30)), 0, 130, 22), ch: plan(charge(at(50)), 0, 150, 24) },
      },
    },
  ],
  numbers: 'About 10,000 Romans. Tacitus says 80,000 Britons died for 400 Romans, which nobody believes. The exact place has never been found.',
  after: 'The Britons charged up a narrowing slope into two volleys of heavy javelins, and then the legion came down on them in wedges. Their own wagons blocked the way out. Boudica died soon after, perhaps by poison. Rome was shocked enough to send a milder governor.',
};

export const trasimene: Battle = {
  id: 'trasimene', name: 'Lake Trasimene', date: '21 June 217 BC', day: [6, 21], year: -217, place: 'Umbria, Italy', era: 'Second Punic War', men: 40,
  field: {
    size: 460, geo: [43.205, 12.065, 190, 5], relief: 0.12, biome: 'italy', sky: 'mist', hours: [5.6, 8.4], skies: [{ h: 5.6, sky: 'mist', haze: 10 }, { h: 7.4, sky: 'mist', haze: 7 }, { h: 8.4, sky: 'mist', haze: 3.6 }], haze: 10, wind: 0.12, forest: 0.32, forestKind: ['oak', 'olive', 'poplar'], bushes: 5, rocks: 2,
    edits: [{ t: 'level', at: [0, 20], r: 270, k: 0.88 }, { t: 'tilt', dir: 180, from: -10, to: 130, h: 30 }, { t: 'hill', at: [214, 6], r: 66, h: 22 }, { t: 'hill', at: [-222, -26], r: 70, h: 22 }],
    paint: [
      { t: 'sea', edge: 'n', at: 98, wob: 9 }, { t: 'road', pts: [[-232, 68], [-150, 58], [-50, 64], [40, 60], [130, 66], [232, 62]], w: 5 },
      { t: 'crop', poly: [[-126, 2], [-52, -4], [-46, 42], [-120, 46]], crop: 'wheat' }, { t: 'crop', poly: [[-36, -6], [40, -10], [48, 40], [-30, 44]], crop: 'stubble' }, { t: 'crop', poly: [[62, -4], [128, 0], [122, 44], [66, 42]], crop: 'wheat' },
      { t: 'crop', poly: [[-196, 88], [-70, 92], [-66, 122], [-200, 120]], crop: 'reeds' }, { t: 'crop', poly: [[30, 92], [120, 90], [126, 120], [24, 122]], crop: 'reeds' },
      { t: 'wood', poly: [[-90, -100], [20, -112], [60, -88], [40, -66], [-80, -72]], n: 22, kind: 'oak' }, { t: 'wood', poly: [[-210, -120], [-120, -130], [-110, -96], [-200, -84]], n: 20, kind: 'oak' }, { t: 'trees', at: [[-150, 30], [-138, 22], [-22, 52], [54, 50], [140, 34], [150, 44], [60, -40], [-60, -36]], kind: 'olive' }, { t: 'trees', at: [[-98, 78], [-20, 80], [66, 78], [160, 80]], kind: 'poplar' },
      ...props('campfire', [188, -58], [204, -66], [172, -70], [214, -48]), ...props('tent', [182, -72, 10], [196, -80, -20], [210, -74, 40], [166, -82, 70], [220, -60, 15]), ...props('boat', [10, 101, 200], [18, 104, 160]), ...props('cart', [-196, 60, 86], [-210, 66, 94], [-182, 66, 80]),
      { t: 'house', at: [92, -30], w: 6, l: 9, h: 2.8, rot: 20, style: 'roman' }, { t: 'house', at: [104, -40], w: 5, l: 6, h: 2.5, rot: -30, style: 'roman' },
    ],
  },
  sides: [
    {
      name: 'Carthage', short: 'Carthage', color: '#6d3f8c', flag: 'carthage', banners: { g1: 'gaul', g2: 'gaul', g3: 'gaul', num: 'numidia', hh: 'gaul' }, music: 'persia',
      units: [
        mine('afr', 'African veterans', 'libyan', 140, 196, 56, 28, { face: 270, note: 'They wear the armour of the last two Roman armies.' }),
        mine('ib', 'Iberians', 'iberian', 140, 136, -34, 28, { leader: { name: 'Hannibal', look: 'hannibal' }, note: 'Hannibal lost the sight of one eye crossing the marshes this spring. He rode the last elephant.' }),
        mine('g1', 'Gauls of the Boii', 'gaul', 150, 52, -36, 30), mine('g2', 'Gauls of the Insubres', 'gaul', 150, -6, -36, 30), mine('g3', 'Gauls from the Po', 'gaul', 140, -64, -36, 28, { note: 'They joined for the plunder. So far they have mostly had marsh fever.' }),
        mine('sling', 'Balearic slingers', 'slinger', 80, 28, 6, 40),
        mine('hh', 'Spanish and Gallic horse', 'heavycav', 90, -122, -36, 23), mine('num', 'Numidians', 'numidian', 100, -174, -30, 25),
      ],
      play: {
        who: 'Hannibal', goal: { kind: 'rout', share: 0.8 }, rules: [{ kind: 'bar', edge: 'w', share: 0.35 }], time: 230,
        task: 'Destroy the column. No more than a third of it may get out along the shore to your left.',
        brief: 'Flaminius has followed you for days past burning farms, and he wants a fight badly. Last night you lit camp fires on the far hills so he would think you were half a day ahead. You are not. Your army is lying on the slope above the lake road, in the mist, and his is walking past below in a long thin line.',
        tip: 'An ambush needs a door and a bolt. The Africans shut the road at the far end, the horse shuts it behind the last cart, and everyone in between comes down the hill at the same moment.',
        zone: [[-215, -130, 160, 12], [184, -40, 218, 84]],
        start: { afr: plan(charge(at(10)), 34, -96, 28, 0), ib: plan(charge(at(10)), 70, -96, 28), g1: plan(charge(at(10)), -2, -96, 30), g2: plan(charge(at(10)), -38, -96, 30), g3: plan(charge(at(10)), -74, -96, 28), sling: plan(skirmish(), 0, -60, 40), hh: plan(charge(at(10)), -117, -98, 23), num: plan(charge(at(10)), -160, -96, 25) },
        best: { afr: plan(hold(), 198, 58, 28, 270), ib: plan(charge(once('afr', 'fights')), 138, 4, 28), g1: plan(charge(once('afr', 'fights')), 92, 2, 30), g2: plan(charge(once('afr', 'fights')), 44, 2, 30), g3: plan(charge(once('afr', 'fights')), -4, 0, 28), sling: plan(skirmish(once('afr', 'fights')), 100, -30, 40), hh: plan(charge(once('afr', 'fights')), -60, -6, 23), num: plan(charge(once('afr', 'fights'), [-130, 56]), -124, -10, 25) },
      },
    },
    {
      name: 'Rome', short: 'Rome', color: '#a8322c', flag: 'rome', music: 'rome',
      units: [
        theirs('van', 'The vanguard', 'princeps', 150, 158, 62, 9, { face: 90, note: 'First through the gap, and marching fast.' }, advance(start, [228, 62]), charge(near(18))),
        theirs('l1', 'First legion', 'hastatus', 130, 116, 61, 6, { face: 90, leader: { name: 'Gaius Flaminius', look: 'legate' } }, advance(start, [228, 62]), hold(near(24))),
        theirs('l2', 'Second legion', 'princeps', 130, 74, 62, 6, { face: 90 }, advance(start, [228, 62]), hold(near(24))),
        theirs('a1', 'Latin allies', 'hastatus', 130, 32, 62, 6, { face: 90 }, advance(start, [228, 62]), hold(near(24))),
        theirs('cav', 'Roman horse', 'eques', 60, -18, 62, 5, { face: 90 }, advance(start, [228, 62]), charge(near(40))),
        theirs('a2', 'Allied rear guard', 'hastatus', 110, -72, 60, 6, { face: 90 }, advance(start, [228, 62]), hold(near(24))),
      ],
      play: {
        who: 'Consul Gaius Flaminius', goal: { kind: 'exit', edge: 'w', share: 0.35 }, time: 180,
        task: 'Get a third of the army out along the shore, to your right.',
        brief: 'You broke camp before sunrise to catch Hannibal, and there is thick mist off the lake. You can see the men in front of you and the camp fires on the far hills. Nothing has been scouted. A moment ago somebody up on the left shouted something, and it was not in Latin.',
        tip: 'You cannot win a battle here, but you can leave one. Put your best men at the head of the column and drive them straight along the road. The rest buy them time.',
        zone: [[-215, 38, 178, 86]],
        start: { van: plan(hold(near(60))), l1: plan(hold(near(60))), l2: plan(hold(near(60))), a1: plan(hold(near(60))), cav: plan(hold(near(60))), a2: plan(hold(near(60))) },
        best: { van: plan(charge(start, [228, 58]), 164, 54, 22, 90), l1: plan(charge(start, [228, 72]), 162, 76, 16, 90), l2: plan(charge(start, [228, 66]), 140, 60, 24, 90), a1: plan(advance(start, [228, 68]), 116, 62, 24, 90), cav: plan(charge(at(10), [120, 82], [228, 80]), 90, 80, 6, 90), a2: plan(hold(), 60, 54, 30, 180) },
      },
    },
  ],
  numbers: 'About 25,000 Romans marched into the gap, and Hannibal had around 50,000 men. Polybius says 15,000 Romans were killed there and as many captured on the road. Hannibal lost about 1,500, most of them Gauls.',
  after: 'The fighting lasted three hours. There was never a Roman line, so the men fought wherever they stood when the shouting began. Many were pushed into the lake and died with the water up to their necks. Six thousand at the head of the column broke through, climbed a hill, and saw what had happened when the mist lifted. They were caught the next day. In Rome a magistrate came out to the crowd and said, "We have been beaten in a great battle."',
};

export const carrhae: Battle = {
  id: 'carrhae', name: 'Carrhae', date: '9 June 53 BC', day: [6, 9], year: -53, place: 'Near Harran, Turkey', era: 'Roman and Parthian wars', men: 30,
  field: {
    size: 480, geo: [36.72, 39.0, 300, 8], relief: 0.2, biome: 'desert', sky: 'hot', hours: [14.2, 18.2], skies: [{ h: 14.2, sky: 'hot' }, { h: 17.2, sky: 'gold' }, { h: 18.2, sky: 'evening', k: 0.8 }], wind: 0.7, weather: 'dust', forest: 0, bushes: 1.5, rocks: 0.5,
    edits: [{ t: 'level', at: [0, 0], r: 280, k: 0.9 }, { t: 'hill', at: [158, 76], r: 34, h: 5.5 }, { t: 'hill', at: [-196, -150], r: 50, h: 4 }],
    paint: [
      { t: 'road', pts: [[-238, 96], [-120, 84], [0, 78], [120, 96], [238, 88]], w: 4 }, { t: 'rough', poly: [[90, -40], [190, -60], [200, 30], [110, 20]] }, { t: 'rough', poly: [[-210, -90], [-110, -110], [-90, -40], [-190, -20]] }, { t: 'crop', poly: [[-236, 40], [-160, 30], [-150, 130], [-236, 140]], crop: 'stubble' },
      ...props('sackcart', [-10, 74, 84], [6, 80, 92], [-26, 82, 70]), ...props('cart', [20, 72, 100], [-40, 76, 80]), ...props('sacks', [2, 70], [-18, 86], [28, 84]), { t: 'trees', at: [[-226, 60], [-222, 112], [-230, 86]], kind: 'palm' },
      { t: 'house', at: [-226, 124], w: 6, l: 8, h: 2.8, rot: 10, style: 'mud' }, { t: 'house', at: [-214, 134], w: 5, l: 6, h: 2.6, rot: -20, style: 'beehive' }, { t: 'house', at: [-230, 142], w: 5, l: 5, h: 2.6, rot: 0, style: 'beehive' },
    ],
  },
  sides: [
    {
      name: 'Parthia', short: 'Parthia', color: '#8a2a5a', flag: 'parthia', music: 'saracen',
      units: [
        mine('a1', 'Horse archers of the far left', 'parthbow', 50, 150, -30, 10, { note: 'A thousand camels follow with nothing but arrows.' }), mine('a2', 'Horse archers of the left', 'parthbow', 50, 92, -40, 13), mine('a3', 'Horse archers of the centre left', 'parthbow', 50, 36, -44, 13),
        mine('cat', 'Cataphracts', 'cataphract', 40, 0, -84, 14, { leader: { name: 'Surena', look: 'cataphract' }, note: 'Man and horse in armour, with a lance twice the length of a man. They kept it under cloaks until the last moment.' }),
        mine('a4', 'Horse archers of the centre right', 'parthbow', 50, -36, -44, 13), mine('a5', 'Horse archers of the right', 'parthbow', 50, -92, -40, 13), mine('a6', 'Horse archers of the far right', 'parthbow', 50, -150, -30, 10),
      ],
      play: {
        who: 'Surena, general of the Parthians', goal: { kind: 'rout', share: 0.55 }, time: 280,
        task: 'Break more than half of the Roman army.',
        brief: 'The richest man in Rome has marched seven legions into an open plain because he also wants to be a famous general. You have nine thousand horsemen with bows and a thousand in steel, and he has four times as many men on foot. They have locked their shields and are waiting for you to run out of arrows. You brought a camel train so that you would not.',
        tip: 'A Roman who can reach you will kill you, so stay out of reach and shoot from every side at once. Keep the lances back until a piece of the square comes loose.',
        zone: [[-200, -200, 200, -16], [120, -16, 220, 180], [-220, -16, -120, 180]],
        start: { a1: plan(charge(), 120, -60, 13), a2: plan(charge(), 72, -60, 13), a3: plan(charge(), 24, -60, 13), a4: plan(charge(), -24, -60, 13), a5: plan(charge(), -72, -60, 13), a6: plan(charge(), -120, -60, 13), cat: plan(charge(), 0, -34, 20) },
        best: { a1: plan(skirmish(), 150, 100, 10, 270), a2: plan(skirmish(), 128, 20, 12, 300), a3: plan(skirmish(), 40, -30, 13), a4: plan(skirmish(), -40, -30, 13), a5: plan(skirmish(), -128, 20, 12, 60), a6: plan(skirmish(), -150, 100, 10, 90), cat: plan(charge(at(170)), 0, -80, 14) },
      },
    },
    {
      name: 'Rome', short: 'Rome', color: '#a8322c', flag: 'rome', banners: { pub: 'gaul' }, music: 'rome',
      units: [
        theirs('f1', 'Front of the square, left', 'legionmail', 150, 34, 38, 34, hold()), theirs('f2', 'Front of the square, right', 'legionmail', 150, -34, 38, 34, { leader: { name: 'Marcus Licinius Crassus', look: 'legate' }, note: 'He is sixty-two and has wanted a triumph for twenty years.' }, hold()),
        theirs('s1', 'Left side of the square', 'legionmail', 150, 76, 80, 34, { face: 90 }, hold()), theirs('s2', 'Right side of the square', 'legionmail', 150, -76, 80, 34, { face: 270 }, hold()),
        theirs('b1', 'Rear of the square, left', 'legionmail', 150, 34, 122, 34, { face: 0 }, hold()), theirs('b2', 'Rear of the square, right', 'legionmail', 150, -34, 122, 34, { face: 0 }, hold()),
        theirs('light', 'Light infantry', 'veles', 120, 0, 60, 40, { note: 'They ran out to throw their javelins once, and ran straight back.' }, hold()),
        theirs('pub', 'Gallic horse', 'gaulcav', 45, 0, 96, 15, { leader: { name: 'Publius Crassus', look: 'eques' }, note: 'A thousand riders lent by Caesar. Publius is the consul\'s son.' }, charge(at(60))), theirs('coh', 'Cohorts of Publius', 'legionmail', 100, 0, 78, 25, advance(at(64))),
      ],
      play: {
        who: 'Marcus Licinius Crassus', goal: { kind: 'exit', edge: 'e', share: 0.45 }, time: 230,
        task: 'Bring almost half of the army to the walls of Carrhae, off to your left.',
        brief: 'There is no hill here, no tree and no water. The enemy will not come close and he will not go away. You have locked shields and waited for him to run out of arrows, and now somebody has seen the camels. The town of Carrhae is over to the left. Your son is asking for permission to charge.',
        tip: 'A square that stands still is a target. Walk, with the shields on the outside, and use the horse only to drive the archers off your road. Whoever chases them does not come back.',
        zone: [[-110, 16, 110, 150]],
        start: { f1: plan(hold()), f2: plan(hold()), s1: plan(hold()), s2: plan(hold()), b1: plan(hold()), b2: plan(hold()), light: plan(hold()), pub: plan(charge(at(60))), coh: plan(advance(at(64))) },
        best: { s2: plan(advance(start, [-236, 80]), -96, 80, 34, 270), f2: plan(advance(start, [-236, 50]), -70, 44, 20, 270), b2: plan(advance(start, [-236, 112]), -70, 116, 20, 270), f1: plan(advance(start, [-236, 58]), -30, 44, 20, 270), b1: plan(advance(start, [-236, 104]), -30, 116, 20, 270), s1: plan(advance(start, [-236, 80]), 4, 80, 30, 270), light: plan(advance(start, [-236, 80]), -60, 80, 20, 270), coh: plan(advance(start, [-236, 80]), -40, 80, 20, 270), pub: plan(charge(at(6), [-150, 80]), -100, 128, 15, 270) },
      },
    },
  ],
  numbers: 'About 36,000 Romans met some 10,000 Parthian horsemen. Plutarch counts 20,000 Roman dead and 10,000 prisoners. Nobody wrote down the Parthian losses, which were small.',
  after: 'The arrows did not run out. Publius charged with the Gauls, was surrounded on a low hill, and his head came back to his father on the point of a spear. After dark the survivors left 4,000 wounded on the field and walked to Carrhae. Crassus was killed a few days later at a meeting about terms. Rome got its captured eagles back thirty-three years later, by asking.',
};
