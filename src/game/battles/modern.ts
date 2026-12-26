import type { Battle } from '../battle.ts';
import { hold, plan, props, shells } from './kit.ts';

export const prokhorovka: Battle = {
  id: 'prokhorovka', name: 'Prokhorovka', date: '12 July 1943', day: [7, 12], year: 1943, place: 'Kursk salient, Soviet Union', era: 'Second World War', men: 5,
  field: {
    size: 520, geo: [51.028, 36.70, 225, 4], relief: 0.8, biome: 'steppe', sky: 'storm', hours: [9, 13], wind: 0.6, forest: 0.12, forestKind: ['oak', 'poplar'], bushes: 4, rocks: 0,
    edits: [{ t: 'ridge', pts: [[-260, 60], [-80, 76], [60, 70], [260, 92]], w: 90, h: 7 }, { t: 'cut', pts: [[-150, 18], [-40, 26], [70, 20]], w: 5, d: 2.2 }],
    paint: [
      { t: 'crop', poly: [[-250, -220], [-60, -230], [-50, -90], [-240, -80]], crop: 'wheat' }, { t: 'crop', poly: [[60, -230], [250, -220], [246, -60], [70, -70]], crop: 'wheat' }, { t: 'crop', poly: [[-230, 120], [-70, 130], [-80, 240], [-240, 236]], crop: 'stubble' }, { t: 'crop', poly: [[90, 130], [240, 140], [240, 240], [96, 236]], crop: 'wheat' },
      { t: 'road', pts: [[10, -260], [4, -80], [20, 30], [6, 260]], w: 6 }, { t: 'trench', pts: [[-110, 66], [-86, 60], [-70, 66], [-44, 62]] }, { t: 'trench', pts: [[40, 60], [62, 66], [84, 58], [110, 64]] }, { t: 'wire', pts: [[-116, 48], [-40, 46]] }, { t: 'wire', pts: [[36, 44], [114, 46]] },
      { t: 'wood', poly: [[-260, -40], [-226, -40], [-220, 40], [-260, 50]], n: 60 }, { t: 'wood', poly: [[200, 10], [260, 0], [260, 60], [214, 60]], n: 60 }, { t: 'house', at: [-150, 190], w: 5.5, l: 8, h: 2.6, rot: 20, style: 'izba' }, { t: 'house', at: [-128, 204], w: 5.5, l: 9, h: 2.6, rot: -60, style: 'izba' }, { t: 'house', at: [-168, 210], w: 5.5, l: 8, h: 2.6, rot: 10, style: 'izba' }, { t: 'prop', at: [-140, 214], kind: 'well' }, shells(13, 30, [-220, -110, 220, 170]), ...props('wreck_t34', [-34, 104, 215], [136, -26, 170]), ...props('wreck_pz4', [-188, 58, 30]),
    ],
  },
  sides: [
    {
      name: '5th Guards Tank Army', short: 'Soviets', color: '#b8342c', flag: 'ussr', music: 'allies',
      units: [
        { id: 't1', name: '29th Tank Corps, first wave', troop: 't34', men: 8, x: -60, z: -150, face: 0, files: 8 },
        { id: 't2', name: '29th Tank Corps, second wave', troop: 't34', men: 8, x: -60, z: -190, face: 0, files: 8 },
        { id: 't3', name: '18th Tank Corps, first wave', troop: 't34', men: 8, x: 70, z: -150, face: 0, files: 8 },
        { id: 't4', name: '18th Tank Corps, second wave', troop: 't34', men: 8, x: 70, z: -190, face: 0, files: 8 },
        { id: 'smg', name: 'Submachine gunners', troop: 'sovsmg', men: 90, x: -60, z: -168, face: 0, files: 30, note: 'They ride in with the tanks.' },
        { id: 'rif1', name: '9th Guards Airborne', troop: 'sovrifle', men: 120, x: 10, z: -130, face: 0, files: 40 },
        { id: 'zis', name: 'Anti-tank guns', troop: 'zis', men: 15, x: 10, z: -110, face: 0 },
      ],
      play: {
        who: 'Pavel Rotmistrov\'s tank crews', goal: { kind: 'take', zone: [0, 72, 34], t: 240 }, time: 240,
        task: 'Take Hill 252.2.',
        brief: 'An SS panzer division sits on the hill with Tigers in the line. A Tiger can kill a T-34 from two kilometres. A T-34 has to be close, and preferably beside it. There is an old anti-tank ditch across the middle of the slope, dug by our own side. The ground between you and them is open wheat.',
        tip: 'Speed is armour. Cross the open ground fast, stay clear of the ditch, and come at the Tigers from the side.',
        zone: [[-230, -240, 230, -90]],
        start: { t1: { orders: { do: 'advance' } }, t2: { orders: { do: 'advance' } }, t3: { orders: { do: 'advance' } }, t4: { orders: { do: 'advance' } }, smg: { orders: { do: 'advance' } }, rif1: { orders: { do: 'advance' } } },
        best: { t1: { x: -170, orders: { do: 'charge', path: [[-176, 10], [-150, 70]] } }, t2: { x: -190, z: -170, orders: { do: 'charge', path: [[-190, 20], [-160, 96]] } }, t3: { x: 130, orders: { do: 'charge', path: [[136, 0], [110, 66]] } }, t4: { x: 160, z: -170, orders: { do: 'charge', path: [[160, 20], [130, 96]] } }, smg: { orders: { do: 'charge', path: [[0, 60]] } }, rif1: { orders: { do: 'advance', path: [[0, 40]] } } },
      },
    },
    {
      name: 'SS Panzer Corps', short: 'Germans', color: '#6c7076', flag: 'reich', music: 'axis',
      units: [
        { id: 'tiger', name: 'Tiger company', troop: 'tiger', men: 4, x: 0, z: 78, face: 180, files: 4 },
        { id: 'p1', name: 'Panzer battalion, left', troop: 'panzer4', men: 6, x: 66, z: 92, face: 180, files: 6 },
        { id: 'p2', name: 'Panzer battalion, right', troop: 'panzer4', men: 6, x: -70, z: 92, face: 180, files: 6 },
        { id: 'gren1', name: '1st Grenadier Company', troop: 'wehr', men: 80, x: -77, z: 62, face: 180, files: 40 },
        { id: 'gren2', name: '2nd Grenadier Company', troop: 'wehr', men: 80, x: 76, z: 60, face: 180, files: 40 },
        { id: 'pak', name: 'Anti-tank guns', troop: 'pak', men: 20, x: 0, z: 56, face: 180 },
        { id: 'mg', name: 'Machine guns', troop: 'mg42', men: 12, x: -31, z: 57, face: 180 },
      ],
      play: {
        who: 'the panzer division on the hill', goal: { kind: 'hold', zone: [0, 72, 34], t: 240 }, time: 250,
        task: 'Hold Hill 252.2 for four minutes.',
        brief: 'You were meant to attack this morning. Then the whole skyline filled with purple warning flares and, behind them, more tanks than you have shells ready for. They are coming at full speed and they will not stop to shoot. Your guns outrange theirs. Your flanks are open.',
        tip: 'Kill them while they are far away. Keep something back for whoever gets round the side.',
        zone: [[-180, 30, 180, 180]],
        start: { tiger: plan(hold(), 0, 44, 4), p1: plan(hold(), 34, 40, 6), p2: plan(hold(), -34, 40, 6), gren1: plan(hold(), -44, 112, 40), gren2: plan(hold(), 48, 118, 40), pak: plan(hold(), 0, 128), mg: plan(hold(), 0, 100) },
        best: { tiger: plan(hold(), 2, 37, 4), p1: plan(hold(), 113, 83, 6), p2: plan(hold(), -142, 97, 6), gren1: plan(hold(), -102, 59, 36), gren2: plan(hold(), 76, 60, 40), pak: plan(hold(), -13, 74), mg: plan(hold(), -27, 66) },
        past: { tiger: plan(null, 0, 70, 4), p1: plan(null, 100, 84, 6), p2: plan(null, -104, 84, 6), gren1: plan(null, -77, 62, 40), gren2: plan(null, 76, 60, 40), pak: plan(null, 0, 56), mg: plan(null, -31, 57) },
      },
    },
  ],
  numbers: 'Around 500 Soviet tanks were thrown against a corps with about 200. The Soviets lost some 230 armoured vehicles that day around Prokhorovka, the Germans far fewer.',
  after: 'The charge was a disaster for the Soviet tank corps. Many T-34s drove into their own anti-tank ditch, and at close range they still came off worse. But the SS corps got no further that day. A day later Hitler called off the offensive, and Germany never took the lead in the east again.',
};

export const gettysburg: Battle = {
  id: 'gettysburg', name: 'Gettysburg', date: '3 July 1863', day: [7, 3], year: 1863, place: 'Cemetery Ridge, Pennsylvania', era: 'American Civil War', men: 9,
  field: {
    size: 460, geo: [39.8125, -77.2405, 285, 3], relief: 0.9, biome: 'meadow', sky: 'summer', hours: [15, 16.3], wind: 0.25, forest: 0.45, forestKind: ['oak', 'beech'], bushes: 3, rocks: 2.5,
    paint: [
      { t: 'crop', poly: [[-200, 30], [-40, 20], [-30, 130], [-200, 140]], crop: 'wheat' }, { t: 'crop', poly: [[60, 40], [200, 30], [206, 140], [70, 150]], crop: 'stubble' }, { t: 'road', pts: [[-230, 58], [-60, 26], [110, -10], [230, -34]], w: 6 }, { t: 'fence', pts: [[-226, 64], [-60, 32], [110, -4], [226, -28]], style: 'post' }, { t: 'fence', pts: [[-226, 50], [-60, 18], [110, -18], [226, -42]], style: 'post' },
      { t: 'wall', pts: [[-190, -118], [-60, -112], [-16, -110]] }, { t: 'wall', pts: [[-16, -110], [-16, -92]] }, { t: 'wall', pts: [[-16, -92], [60, -94]] }, { t: 'breastwork', pts: [[60, -94], [190, -98]], style: 'logs' }, { t: 'wood', poly: [[8, -126], [26, -128], [30, -144], [10, -146]], n: 420, kind: 'oak' },
      { t: 'wood', poly: [[-230, 168], [230, 176], [230, 230], [-230, 230]], n: 90 }, { t: 'house', at: [150, -4], w: 7, l: 10, h: 5, rot: -12, style: 'brick' }, { t: 'house', at: [166, 18], w: 9, l: 15, h: 5, rot: -12, style: 'barn' }, { t: 'fence', pts: [[-120, 60], [-124, 160]], style: '' }, { t: 'fence', pts: [[40, 20], [44, 150]], style: '' },
    ],
  },
  sides: [
    {
      name: 'Army of the Potomac', short: 'Union', color: '#2f5da8', flag: 'union', music: 'union',
      units: [
        { id: 'webb', name: 'Webb\'s Philadelphians', troop: 'union', men: 130, x: 18, z: -94, face: 0, files: 64, note: 'They hold the angle in the wall.' },
        { id: 'hall', name: 'Hall\'s brigade', troop: 'union', men: 120, x: 84, z: -97, face: 0, files: 60 },
        { id: 'harrow', name: 'Harrow\'s brigade', troop: 'union', men: 110, x: 146, z: -100, face: 0, files: 55 },
        { id: 'smyth', name: 'Smyth\'s brigade', troop: 'union', men: 130, x: -60, z: -114, face: 0, files: 64, leader: { name: 'Hancock', look: 'hancock', horse: 'h_officer' } },
        { id: 'ohio', name: '8th Ohio', troop: 'union', men: 50, x: -176, z: -40, face: 0, files: 25, note: 'Out in front, on the flank of the attack.' },
        { id: 'cush', name: 'Cushing\'s battery', troop: 'napoleon', men: 18, x: 6, z: -108, face: 0 },
        { id: 'cowan', name: 'Cowan\'s battery', troop: 'napoleon', men: 18, x: 60, z: -110, face: 0 },
        { id: 'res', name: 'Reserve regiments', troop: 'union', men: 100, x: 20, z: -170, face: 0, files: 50 },
      ],
      play: {
        who: 'Winfield Hancock\'s II Corps', goal: { kind: 'hold', zone: [6, -100, 30], t: 210 }, time: 220,
        task: 'Hold the Angle for three and a half minutes.',
        brief: 'The guns have stopped. Twelve thousand men have stepped out of the trees across the valley and they are walking towards a clump of oaks just behind your wall. They have three quarters of a mile of open field to cross, and two rail fences. You have a low stone wall and not quite enough men behind it.',
        tip: 'Shoot from the wall, not in front of it. The regiments on the ends can swing out and fire along the enemy line.',
        zone: [[-210, -210, 210, -80], [-210, -80, -150, -10]],
        start: { webb: plan(hold(), 18, -150, 13), hall: plan(hold(), 84, -150, 12), harrow: plan(hold(), 146, -150, 11), smyth: plan(hold(), -60, -150, 13), cush: plan(hold(), 0, -186), cowan: plan(hold(), 60, -186), res: plan(hold(), 19, -198, 10) },
        best: { webb: plan(hold(), 22, -94, 60), hall: plan(hold(), 97, -97, 56), harrow: plan(hold(), 150, -100, 55), smyth: plan(hold(), -64, -114, 64), cush: plan(hold(), -22, -96), cowan: plan(hold(), 60, -96), ohio: { orders: { do: 'advance', when: { on: 'time', t: 70 }, path: [[-120, 10]] } }, res: plan(hold(), 0, -140, 50) },
      },
    },
    {
      name: 'Army of Northern Virginia', short: 'Confederacy', color: '#9a7a4c', flag: 'csa', music: 'dixie',
      units: [
        { id: 'garnett', name: 'Garnett\'s brigade', troop: 'confed', men: 140, x: 30, z: 150, face: 180, files: 70, ai: [{ when: { on: 'start' }, do: 'charge', path: [[0, 20], [-4, -60]] }] },
        { id: 'kemper', name: 'Kemper\'s brigade', troop: 'confed', men: 140, x: 110, z: 150, face: 180, files: 70, ai: [{ when: { on: 'start' }, do: 'charge', path: [[70, 10], [40, -70]] }] },
        { id: 'armi', name: 'Armistead\'s brigade', troop: 'confed', men: 150, x: 60, z: 166, face: 180, files: 75, leader: { name: 'Armistead', look: 'armistead' }, ai: [{ when: { on: 'start' }, do: 'charge', path: [[20, 30], [0, -60]] }] },
        { id: 'pett', name: 'Pettigrew\'s division, first line', troop: 'confed', men: 160, x: -60, z: 150, face: 180, files: 80, ai: [{ when: { on: 'start' }, do: 'charge', path: [[-50, 20], [-40, -60]] }] },
        { id: 'pett2', name: 'Pettigrew\'s division, left', troop: 'confed', men: 130, x: -150, z: 152, face: 180, files: 65, ai: [{ when: { on: 'start' }, do: 'charge', path: [[-110, 30], [-90, -60]] }] },
        { id: 'trim', name: 'Trimble\'s division', troop: 'confed', men: 150, x: -90, z: 170, face: 180, files: 75, ai: [{ when: { on: 'time', t: 8 }, do: 'charge', path: [[-60, 40], [-50, -60]] }] },
        { id: 'guns', name: 'Alexander\'s guns', troop: 'csagun', men: 24, x: 0, z: 130, face: 180 },
      ],
      play: {
        who: 'James Longstreet, under protest', goal: { kind: 'take', zone: [6, -100, 30], t: 230 }, time: 230,
        task: 'Break through at the clump of trees.',
        brief: 'General Lee wants the centre of the Union line. It is a long walk across open fields to that wall, with guns on it all the way. You have told him no fifteen thousand men ever arrayed for battle could take that position. He has given the order anyway.',
        tip: 'A wide front gives them more to shoot at. Keep moving at the fences, and bring everything to one short piece of wall.',
        zone: [[-210, 110, 210, 210]],
        start: { garnett: { orders: { do: 'advance' } }, kemper: { orders: { do: 'advance' } }, armi: { orders: { do: 'hold' } }, pett: { orders: { do: 'advance' } }, pett2: { orders: { do: 'hold' } }, trim: { orders: { do: 'hold' } } },
        best: { garnett: { x: 10, z: 140, files: 40, orders: { do: 'charge' } }, kemper: { x: 50, z: 140, files: 40, orders: { do: 'charge', path: [[30, -60]] } }, armi: { x: 10, z: 160, files: 40, orders: { do: 'charge' } }, pett: { x: -34, z: 140, files: 40, orders: { do: 'charge', path: [[-24, -60]] } }, trim: { x: -30, z: 162, files: 40, orders: { do: 'charge', path: [[-10, -60]] } }, pett2: { x: -80, z: 144, files: 40, orders: { do: 'charge', path: [[-60, -60]] } } },
      },
    },
  ],
  numbers: 'About 12,500 Confederates attacked roughly 6,500 defenders. Half of the attackers were killed, wounded or captured. Union losses were about 1,500.',
  after: 'The Union artillery tore gaps in the lines all the way across, and regiments on both flanks swung out to fire into the sides of the attack. A few hundred men followed Armistead over the wall with his hat on his sword. They got as far as Cushing\'s guns. Lee rode out to meet the survivors and told them it was all his fault.',
};
