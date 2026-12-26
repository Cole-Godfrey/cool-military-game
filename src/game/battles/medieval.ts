import type { Battle } from '../battle.ts';
import { advance, at, charge, hold, houses, mine, near, once, plan, props, shaped, skirmish, start, theirs } from './kit.ts';

export const tours: Battle = {
  id: 'tours', name: 'Tours', date: 'October 732', day: [10, 10], year: 732, place: 'Between Tours and Poitiers, France', era: 'Early Middle Ages', men: 15,
  field: {
    size: 420, geo: [46.72, 0.5, 190, 5], relief: 0.35, biome: 'autumn', sky: 'frost', hours: [13, 17.5], skies: [{ h: 13, sky: 'frost' }, { h: 15.6, sky: 'frost' }, { h: 16.7, sky: 'sunset', k: 0.95 }, { h: 17.5, sky: 'nightfall', k: 2.1 }], wind: 0.4, forest: 0.6, forestKind: ['autumn', 'oak'], bushes: 3, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 40], r: 230, k: 0.75 }, { t: 'hill', at: [0, -80], r: 120, rz: 80, h: 9, flat: 0.35 }],
    paint: [
      { t: 'wood', poly: [[70, -210], [66, -120], [84, -50], [130, -30], [210, -40], [210, -210]], n: 34, kind: 'autumn' }, { t: 'wood', poly: [[-70, -210], [-66, -120], [-84, -50], [-130, -30], [-210, -40], [-210, -210]], n: 34, kind: 'autumn' }, { t: 'road', pts: [[10, -210], [4, -90], [-8, 40], [6, 210]], w: 5 },
      { t: 'crop', poly: [[-150, 6], [-20, 0], [-16, 90], [-160, 96]], crop: 'stubble' }, { t: 'crop', poly: [[16, 0], [140, 10], [150, 90], [18, 94]], crop: 'plough' },
      ...[[-60, 178], [-30, 186], [30, 182], [62, 176], [90, 188], [-94, 188]].map(([x, z], i) => ({ t: 'prop' as const, at: [x, z] as [number, number], kind: i % 3 ? 'tentround' : 'pavilion', rot: i * 50 })), { t: 'prop', at: [0, 176], kind: 'cart', rot: 30 }, { t: 'prop', at: [-12, 184], kind: 'barrels' }, { t: 'prop', at: [14, 188], kind: 'sacks' }, { t: 'prop', at: [48, 190], kind: 'cart', rot: -60 },
    ],
  },
  sides: [
    {
      name: 'The Franks', short: 'Franks', color: '#2c6a58', flag: 'franks', music: 'medieval',
      units: [
        mine('mar', 'Household of Charles', 'frank', 130, 0, -60, 26, { leader: { name: 'Charles', look: 'martel' }, note: 'After today they call him the Hammer.' }), mine('f1', 'Franks of Austrasia', 'frank', 140, 32, -60, 28), mine('f2', 'Franks of Neustria', 'frank', 140, -32, -60, 28), mine('f3', 'Burgundians', 'frank', 130, 0, -90, 26),
        mine('l1', 'Levy of Poitou', 'franklevy', 110, 64, -64, 22, { note: 'Farmers. Some brought hay forks.' }), mine('l2', 'Levy of Touraine', 'franklevy', 110, -64, -64, 22),
      ],
      play: {
        who: 'Charles, Mayor of the Palace', goal: { kind: 'hold', zone: [0, -66, 38], t: 220 }, time: 222,
        task: 'Hold the hill until dark.',
        brief: 'An army of horsemen has ridden up from Spain, burned Bordeaux and loaded its wagons with everything it could lift. You have no cavalry worth the name. You do have a wooded hill, cold weather and men who have fought beside you for fifteen years.',
        tip: 'Horses will not run onto a solid hedge of spears. They will happily run around the end of one.',
        zone: [[-120, -160, 120, 0]],
        start: { mar: plan(hold(), 0, -14, 32), f1: plan(hold(), 40, -14, 35), f2: plan(hold(), -40, -14, 35), f3: plan(hold(), 0, -60, 26), l1: plan(hold(), 88, -14, 28), l2: plan(hold(), -88, -14, 28) },
        best: { mar: plan(shaped(hold(), 'wall'), 0, -58, 26), f1: plan(shaped(hold(), 'wall'), 27, -60, 24), f2: plan(shaped(hold(), 'wall'), -27, -60, 24), f3: plan(shaped(hold(), 'square'), 0, -84, 24), l1: plan(hold(), 50, -74, 16), l2: plan(hold(), -50, -74, 16) },
      },
    },
    {
      name: 'The Umayyad army', short: 'Umayyads', color: '#c08a2c', flag: 'umayyad', music: 'saracen',
      units: [
        theirs('abd', 'Guard of Abd al-Rahman', 'umayyad', 100, 0, 104, 25, { leader: { name: 'Abd al-Rahman', look: 'umayyad' } }, charge(at(80))), theirs('u1', 'Syrian horse', 'umayyad', 110, 46, 84, 28, charge(at(8))), theirs('u2', 'Yemeni horse', 'umayyad', 110, -46, 84, 28, charge(at(14))), theirs('u3', 'Horse of Andalusia', 'umayyad', 110, 0, 84, 28, charge(at(40))),
        theirs('b1', 'Berbers of the Rif', 'berber', 100, 96, 80, 25, skirmish(at(4)), charge(at(90))), theirs('b2', 'Berbers of Tangier', 'berber', 100, -96, 80, 25, skirmish(at(4)), charge(at(100))), theirs('ft', 'Berber foot', 'saracen', 150, 0, 124, 38, advance(at(30))),
      ],
      play: {
        who: 'Abd al-Rahman al-Ghafiqi', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Break the Frankish line.',
        brief: 'Seven days you have waited for the Franks to come down from that hill. They will not, and winter is coming. Half your men keep looking over their shoulders at the camp where the treasure is. It has to be today.',
        tip: 'Their front is a wall. The woods at each end are thinner than they look, and the levies are standing next to them.',
        zone: [[-160, 40, 160, 160]],
        start: { abd: plan(hold()), u1: plan(hold()), u2: plan(hold()), u3: plan(hold()), b1: plan(hold()), b2: plan(hold()), ft: plan(hold()) },
        best: { abd: plan(charge(at(70)), 30, 100, 16), u1: plan(charge(at(36)), 70, 80, 16), u2: plan(charge(at(36)), -70, 80, 16), u3: plan(charge(at(60)), 0, 90, 28), b1: plan(skirmish(), 60, 56, 25), b2: plan(skirmish(), -60, 56, 25), ft: plan(advance(), 0, 60, 38) },
      },
    },
  ],
  numbers: 'Nobody knows. Modern guesses are around 15,000 to 20,000 on each side. Charles lost perhaps a thousand, the Umayyads many more.',
  after: 'The Franks stood "like a wall of ice", a writer in Spain recorded, and the horsemen broke on it again and again. Late in the day word spread that someone was robbing the camp. Riders turned back to save their loot, others took it for a retreat, and Abd al-Rahman was killed trying to stop them. Next morning the tents were empty.',
};

export const hastings: Battle = {
  id: 'hastings', name: 'Hastings', date: '14 October 1066', day: [10, 14], year: 1066, place: 'Senlac Hill, Sussex', era: 'Norman Conquest', men: 8,
  field: {
    size: 420, geo: [50.9118, 0.4875, 335, 2.6], relief: 0.4, biome: 'green', sky: 'afternoon', hours: [10, 17.3], skies: [{ h: 10, sky: 'afternoon' }, { h: 14.8, sky: 'afternoon' }, { h: 16.2, sky: 'gold' }, { h: 16.8, sky: 'dusk', k: 1.05 }, { h: 17.4, sky: 'nightfall', k: 2.2 }], wind: 0.5, forest: 0.62, forestKind: ['autumn', 'oak'], bushes: 4, rocks: 0.3,
    edits: [{ t: 'level', at: [0, 0], r: 220, k: 0.75 }, { t: 'ridge', pts: [[-150, 74], [-50, 68], [40, 68], [140, 80]], w: 52, h: 12, back: 70 }, { t: 'cut', pts: [[-200, -14], [-60, -8], [60, -12], [200, -4]], w: 5, d: 0.7, soft: 9 }],
    paint: [
      { t: 'marsh', poly: [[120, -30], [200, -36], [206, 10], [130, 14]] }, { t: 'marsh', poly: [[-196, -34], [-110, -28], [-116, 6], [-200, 8]] }, { t: 'road', pts: [[-10, -210], [-4, -80], [6, 40], [0, 210]], w: 4 },
      { t: 'wood', poly: [[128, 40], [210, 30], [210, 210], [110, 210], [116, 110]], n: 34, kind: 'autumn' }, { t: 'wood', poly: [[-128, 40], [-210, 30], [-210, 210], [-110, 210], [-116, 110]], n: 34, kind: 'autumn' }, { t: 'trees', at: [[-14, 76], [40, 100]], kind: 'bare' },
    ],
  },
  sides: [
    {
      name: 'Normandy', short: 'Normans', color: '#345a9c', flag: 'normandy', music: 'medieval',
      units: [
        mine('will', 'Duke William\'s knights', 'normancav', 110, 0, -96, 28, { leader: { name: 'William', look: 'william' }, note: 'He put his mail on back to front this morning and called it lucky.' }), mine('k1', 'Norman knights', 'normancav', 100, -56, -96, 25), mine('bret', 'Breton knights', 'normancav', 90, 60, -96, 23),
        mine('ft1', 'Breton foot', 'norman', 140, 52, -66, 28), mine('ft2', 'Norman foot', 'norman', 140, 0, -66, 28), mine('ft3', 'Franco-Flemish foot', 'norman', 140, -52, -66, 28), mine('ar1', 'Archers of Évreux', 'normanbow', 90, 26, -42, 36), mine('ar2', 'Archers of Louviers', 'normanbow', 90, -26, -42, 36),
      ],
      play: {
        who: 'William, Duke of Normandy', goal: { kind: 'kill', unit: 'har' }, time: 270,
        task: 'Kill King Harold before dark.',
        brief: 'The English are packed along the ridge above you, shield against shield, with woods on both sides. Harold stands in the middle under his banner. His best men carry axes that can go through a horse. You have archers and knights and he has neither, but everything you own has to go uphill.',
        tip: 'Tired men behind battered shields break. Arrows first, then foot, then horse, and never all of it at once.',
        zone: [[-150, -170, 150, -24]],
        start: { will: plan(hold()), k1: plan(hold()), bret: plan(hold()), ft1: plan(hold()), ft2: plan(hold()), ft3: plan(hold()), ar1: plan(hold()), ar2: plan(hold()) },
        best: { ar1: plan(advance(start, [20, 8]), 20, -36, 36), ar2: plan(advance(start, [-20, 8]), -20, -36, 36), ft1: plan(advance(at(46)), 44, -60, 28), ft2: plan(advance(at(46)), 0, -60, 28), ft3: plan(advance(at(46)), -44, -60, 28), bret: plan(charge(at(110)), 60, -84, 18), k1: plan(charge(at(110)), -60, -84, 18), will: plan(charge(at(130)), 0, -96, 22) },
      },
    },
    {
      name: 'England', short: 'English', color: '#b0342b', flag: 'wessex', music: 'medieval',
      units: [
        theirs('har', 'King Harold\'s housecarls', 'huscarl', 130, 0, 66, 26, { leader: { name: 'Harold', look: 'harold' }, note: 'They marched 190 miles from Yorkshire, where they won.' }, shaped(hold(start), 'wall')), theirs('gyr', 'Housecarls of Gyrth', 'huscarl', 110, 0, 84, 26, hold(start), advance(once('har', 'breaks'))),
        theirs('fy1', 'Fyrd of Kent', 'fyrd', 140, -28, 66, 26, shaped(hold(start), 'wall')), theirs('fy2', 'Fyrd of London', 'fyrd', 140, 28, 66, 26, shaped(hold(start), 'wall')), theirs('fy3', 'Fyrd of Sussex', 'fyrd', 140, -58, 70, 26, shaped(hold(start), 'wall')), theirs('fy4', 'Fyrd of Hampshire', 'fyrd', 140, 58, 70, 26, shaped(hold(start), 'wall'), charge(once('bret', 'breaks'))), theirs('fy5', 'Fyrd of the shires', 'fyrd', 130, -90, 78, 24, shaped(hold(start), 'wall')),
      ],
      play: {
        who: 'Harold Godwinson, King of England', goal: { kind: 'hold', zone: [0, 70, 40], t: 250 }, time: 252, rules: [{ kind: 'keep', unit: 'har' }],
        task: 'Hold the ridge until dark, and live.',
        brief: 'Three weeks ago you destroyed a Viking army in the north. Then you walked back, and now there is a second invasion. If you still hold this hill at nightfall, more men will arrive and William will have the sea behind him. The fyrd will want to chase anyone who runs. Do not let them.',
        tip: 'Close up, deep, on the crest. Cavalry can only come up the front if the woods guard your ends.',
        zone: [[-126, 20, 126, 130]],
        start: { har: plan(hold(), 0, 30, 36), gyr: plan(hold(), 44, 30, 32), fy1: plan(hold(), -42, 30, 40), fy2: plan(hold(), 88, 30, 35), fy3: plan(hold(), -84, 30, 35), fy4: plan(hold(), 40, 60, 40), fy5: plan(hold(), -40, 60, 40) },
        best: { har: plan(shaped(hold(), 'wall'), 0, 74, 24), gyr: plan(hold(), 0, 90, 24), fy1: plan(shaped(hold(), 'wall'), -26, 72, 24), fy2: plan(shaped(hold(), 'wall'), 26, 72, 24), fy3: plan(shaped(hold(), 'wall'), -52, 74, 22), fy4: plan(shaped(hold(), 'wall'), 52, 74, 22), fy5: plan(hold(), 30, 94, 30) },
      },
    },
  ],
  numbers: 'Around 7,000 to 8,000 men on each side. Perhaps 2,000 Normans and 4,000 English died.',
  after: 'The shield wall held all morning. Twice the Normans fled or pretended to, and English levies ran down the slope after them and were cut off. By late afternoon the line was too thin to cover the ridge. Harold was killed, by an arrow or by swords or by both. William was crowned at Christmas and English lost half its words for food.',
};

export const hattin: Battle = {
  id: 'hattin', name: 'Hattin', date: '4 July 1187', day: [7, 4], year: 1187, place: 'Horns of Hattin, Galilee', era: 'The Crusades', men: 18,
  field: {
    size: 460, geo: [32.799, 35.46, 75, 5], relief: 0.3, biome: 'levant', sky: 'hot', hours: [14.5, 17], wind: 0.7, weather: 'ash', forest: 0.05, forestKind: ['olive'], bushes: 4, rocks: 5,
    edits: [{ t: 'level', at: [0, 20], r: 250, k: 0.8 }, { t: 'hill', at: [70, -30], r: 40, h: 13, flat: 0.2 }, { t: 'hill', at: [118, -50], r: 38, h: 15, flat: 0.2 }, { t: 'tilt', dir: 0, from: 110, to: 230, h: -14 }],
    paint: [
      { t: 'road', pts: [[-20, -230], [-10, -90], [-24, 30], [-10, 230]], w: 5 }, { t: 'rough', poly: [[40, -60], [150, -90], [160, -10], [50, 4]] }, { t: 'crop', poly: [[-170, -80], [-60, -90], [-56, 10], [-180, 20]], crop: 'bare' }, { t: 'crop', poly: [[-150, 60], [-50, 56], [-44, 130], [-160, 136]], crop: 'stubble' }, { t: 'trees', at: [[-190, -150], [-176, 60], [150, 120], [180, 40]], kind: 'olive' },
      { t: 'prop', at: [-34, -150], kind: 'cart', rot: 14 }, { t: 'prop', at: [10, -164], kind: 'cart', rot: -30 }, { t: 'prop', at: [-6, -176], kind: 'pavilion', rot: 0 }, { t: 'prop', at: [96, 0], kind: 'campfire' }, { t: 'prop', at: [-90, -20], kind: 'campfire' }, { t: 'prop', at: [-130, 40], kind: 'campfire' }, { t: 'prop', at: [40, 40], kind: 'campfire' },
    ],
  },
  sides: [
    {
      name: 'Kingdom of Jerusalem', short: 'Crusaders', color: '#c0902a', flag: 'jerusalem', banners: { ray: 'tripoli', temp: 'templar', hosp: 'hospital' }, music: 'medieval',
      units: [
        mine('ray', 'Raymond of Tripoli', 'crusader', 80, 0, -70, 20, { leader: { name: 'Raymond', look: 'crusader' }, note: 'He told everyone not to come here.' }), mine('temp', 'Knights Templar', 'templar', 80, 0, -130, 20), mine('hosp', 'Knights Hospitaller', 'hospitaller', 80, -40, -130, 20), mine('guy', 'King Guy and the True Cross', 'crusader', 90, 0, -100, 23, { leader: { name: 'King Guy', look: 'crusader' } }),
        mine('s1', 'Sergeants of Acre', 'sergeant', 130, 34, -74, 26), mine('s2', 'Sergeants of Tyre', 'sergeant', 130, -34, -74, 26), mine('s3', 'Sergeants of Jerusalem', 'sergeant', 130, 34, -110, 26), mine('s4', 'Sergeants of Nablus', 'sergeant', 120, -70, -100, 24), mine('xb', 'Crossbowmen', 'crossbow', 90, 0, -46, 45),
      ],
      play: {
        who: 'Guy of Lusignan, King of Jerusalem', goal: { kind: 'exit', edge: 'n', share: 0.3 }, time: 210,
        task: 'Get three men in ten through to the water ahead.',
        brief: 'You marched all yesterday without a drop. The Sea of Galilee is shining six miles down the road and Saladin is standing in front of it. His men have lit the dry grass so the smoke blows in your faces. The foot soldiers are close to giving up. Nobody is asking you to win any more.',
        tip: 'A charge of knights makes a hole. It closes behind them, so everyone who means to use it must be right there.',
        zone: [[-130, -180, 130, -30]],
        start: { ray: plan(hold()), temp: plan(hold()), hosp: plan(hold()), guy: plan(hold()), s1: plan(hold()), s2: plan(hold()), s3: plan(hold()), s4: plan(hold()), xb: plan(hold()) },
        best: { ray: plan(charge(start, [-80, 90], [-76, 222]), -90, -44, 14), temp: plan(charge(start, [-56, 90], [-60, 222]), -62, -44, 14), hosp: plan(charge(at(2), [-70, 90], [-70, 222]), -76, -62, 14), guy: plan(charge(at(4), [-64, 90], [-66, 222]), -66, -78, 16), s1: plan(charge(at(3), [-90, 222]), -104, -72, 14), s2: plan(charge(at(3), [-50, 222]), -36, -64, 14), s3: plan(advance(), 14, -60, 26), s4: plan(charge(at(8), [-70, 222]), -70, -98, 14), xb: plan(hold(), -10, -40, 45) },
      },
    },
    {
      name: 'The army of Saladin', short: 'Saladin', color: '#2f7a52', flag: 'ayyubid', music: 'saracen',
      units: [
        theirs('sal', 'Saladin\'s guard', 'mamluk', 90, -10, 116, 23, { leader: { name: 'Saladin', look: 'saladin' }, note: 'He is said to have gone pale and pulled at his beard.' }, charge(near(60))), theirs('a1', 'Wing of Taqi al-Din', 'ayyubid', 100, -90, 70, 25, charge(near(70))), theirs('a2', 'Wing of Gökböri', 'ayyubid', 100, 90, 64, 25, charge(at(20))), theirs('a3', 'Ayyubid horse', 'ayyubid', 100, 36, 84, 25, charge(near(60))),
        theirs('h1', 'Turkmen horse archers', 'horsearcher', 90, -60, 40, 23, skirmish(at(1))), theirs('h2', 'Kurdish horse archers', 'horsearcher', 90, 50, 36, 23, skirmish(at(1))), theirs('h3', 'Horse archers of Mosul', 'horsearcher', 80, -122, -39, 20, { face: 90 }, skirmish(at(4))),
        theirs('f1', 'Foot of Syria', 'saracen', 150, -34, 88, 38, advance(near(60))), theirs('f2', 'Foot of Egypt', 'saracen', 150, 0, 97, 38, advance(near(60))), theirs('bow', 'Archers', 'saracenbow', 90, -20, 66, 45),
      ],
      play: {
        who: 'Salah al-Din Yusuf', goal: { kind: 'rout', share: 0.7 }, time: 200,
        task: 'Destroy the army of Jerusalem.',
        brief: 'You took the castle at Tiberias to make them march, and they marched. They have had no water for a day and a night. If the knights break through to the lake they will drink, and all of this was for nothing. Your nephew holds one wing. He has an idea about opening the line to let them pass.',
        tip: 'Keep arrows on them, keep the road shut, and do not meet the first charge head on.',
        zone: [[-170, 10, 170, 170], [-190, -120, -120, 10]],
        start: { sal: plan(hold()), a1: plan(hold()), a2: plan(hold()), a3: plan(hold()), h1: plan(hold()), h2: plan(hold()), h3: plan(hold()), f1: plan(hold()), f2: plan(hold()), bow: plan(hold()) },
        best: { sal: plan(charge(once('f1', 'fights')), -70, 160, 23), a1: plan(charge(once('f1', 'fights')), -140, 96, 20), a2: plan(charge(at(12), [40, -80], [-40, -110]), 100, 40, 20), a3: plan(charge(once('f1', 'fights')), 10, 110, 25), h1: plan(skirmish(), -80, 30, 23), h2: plan(skirmish(), 10, 30, 23), h3: plan(skirmish(), -140, -40, 20), f1: plan(hold(), -84, 118, 30), f2: plan(hold(), -50, 118, 30), bow: plan(hold(), -66, 86, 45) },
      },
    },
  ],
  numbers: 'About 20,000 crusaders, 1,200 of them knights, against 30,000. Only some 3,000 got away.',
  after: 'Raymond\'s knights charged and the Muslim line simply opened, let them through and closed again. The rest were driven up onto the Horns, where they charged twice more before collapsing from thirst. Saladin gave King Guy iced water with his own hand. Jerusalem surrendered that October, and the Third Crusade was called to take it back.',
};

export const peipus: Battle = {
  id: 'peipus', name: 'Battle on the Ice', date: '5 April 1242', day: [4, 5], year: 1242, place: 'Lake Peipus, Estonia and Russia', era: 'Northern Crusades', men: 5,
  field: {
    size: 420, geo: [58.24, 27.48, 280, 4], relief: 0.3, biome: 'snow', sky: 'winter', hours: [7, 9.5], wind: 0.6, forest: 0.55, forestKind: ['snowpine', 'snowpine', 'bare'], bushes: 1, rocks: 1,
    edits: [{ t: 'level', at: [0, 60], r: 330, k: 0.98 }], bumps: 0.35,
    paint: [
      { t: 'river', pts: [[-330, 100], [-120, 96], [0, 100], [120, 94], [330, 100]], w: 270, frozen: true }, { t: 'rough', poly: [[-210, -58], [-60, -52], [80, -56], [210, -50], [210, -40], [-210, -44]] }, { t: 'wood', poly: [[-210, -210], [210, -210], [210, -120], [60, -108], [-70, -112], [-210, -124]], n: 30, kind: 'snowpine' },
      { t: 'prop', at: [60, -88], kind: 'stone', s: 2.2 }, { t: 'prop', at: [64, -82], kind: 'stone', s: 1.4 }, { t: 'prop', at: [-90, -76], kind: 'boat', rot: 40 }, { t: 'prop', at: [-104, -80], kind: 'boat', rot: -20 },
    ],
  },
  sides: [
    {
      name: 'Novgorod', short: 'Novgorod', color: '#b0342b', flag: 'novgorod', music: 'rus',
      units: [
        mine('nev', 'Druzhina of Alexander', 'druzhina', 90, 0, -86, 23, { leader: { name: 'Alexander Nevsky', look: 'nevsky' }, note: 'Twenty years old, and already named after one river battle.' }), mine('and', 'Druzhina of Andrei', 'druzhina', 80, 60, -84, 20), mine('m1', 'Novgorod militia', 'militia', 170, 0, -36, 34), mine('m2', 'Ladoga militia', 'militia', 170, 40, -36, 34), mine('m3', 'Pskov militia', 'militia', 160, -40, -36, 32),
        mine('bow', 'Archers', 'rusarcher', 100, 0, -14, 50), mine('ha', 'Horse archers', 'horsearcher', 60, -90, -50, 15),
      ],
      play: {
        who: 'Prince Alexander of Novgorod', goal: { kind: 'rout', share: 0.75 }, time: 220,
        task: 'Break the knights on the ice.',
        brief: 'The crusaders form a wedge with the heaviest knights at its tip and ram it through whatever is in front. Your townsmen will be in front. The lake is frozen a metre thick and as flat as a table, which suits them very well until they stop moving.',
        tip: 'Let the point of the wedge go in and get stuck. Then close both hands around it.',
        zone: [[-150, -104, 150, -4]],
        start: { nev: plan(hold()), and: plan(hold(), 40, -84), m1: plan(advance()), m2: plan(advance()), m3: plan(advance()), bow: plan(hold()), ha: plan(hold()) },
        best: { nev: plan(charge(once('m1', 'fights'), [96, 6]), 104, -40, 15), and: plan(charge(once('m1', 'fights'), [-96, 6]), -104, -40, 15), m1: plan(hold(), 0, -44, 26), m2: plan(charge(once('m1', 'fights')), 36, -40, 34), m3: plan(charge(once('m1', 'fights')), -36, -40, 34), bow: plan(skirmish(), 0, -22, 50), ha: plan(skirmish(), -70, -20, 15) },
      },
    },
    {
      name: 'The Teutonic Order', short: 'Teutons', color: '#3c4a5a', flag: 'teutonic', music: 'medieval',
      units: [
        theirs('teu', 'Teutonic Knights', 'teuton', 100, 0, 84, 12, { leader: { name: 'Hermann of Dorpat', look: 'teuton' }, note: 'A bishop, in armour.' }, shaped(charge(at(4)), 'wedge')), theirs('liv', 'Livonian knights', 'teuton', 80, 0, 116, 16, charge(at(10))), theirs('e1', 'Estonians of Dorpat', 'estonian', 150, 40, 100, 30, advance(at(4))), theirs('e2', 'Estonians of Sakala', 'estonian', 150, -40, 100, 30, advance(at(4))), theirs('e3', 'Estonians of Ugandi', 'estonian', 140, 0, 140, 28, advance(at(8))), theirs('xb', 'Crossbows', 'crossbow', 80, 0, 62, 40, advance(at(1), [0, 40])),
      ],
      play: {
        who: 'Bishop Hermann of Dorpat', goal: { kind: 'rout', share: 0.7 }, time: 220,
        task: 'Smash the army of Novgorod.',
        brief: 'Heretics in the bishop\'s view, rivals in everyone else\'s. Their infantry is townsmen with spears, thick in the middle. Two good bodies of horse are somewhere behind. Your own foot are Estonians you conquered recently, and they fight accordingly.',
        tip: 'The wedge works if it comes out of the other side. Do not aim it at the deepest part.',
        zone: [[-150, 30, 150, 180]],
        start: { teu: plan(hold()), liv: plan(hold()), e1: plan(hold()), e2: plan(hold()), e3: plan(hold()), xb: plan(hold()) },
        best: { teu: plan(shaped(charge(at(24)), 'wedge'), -66, 70, 12), liv: plan(charge(at(32)), -80, 90, 16), e1: plan(advance(at(8)), -20, 66, 30), e2: plan(advance(at(8)), 20, 66, 30), e3: plan(advance(at(8)), 58, 70, 28), xb: plan(advance(start, [-60, 30]), -60, 46, 40) },
      },
    },
  ],
  numbers: 'Roughly 2,600 on the crusader side and 5,000 on the other. The order\'s own chronicle admits to twenty dead brothers and six captured.',
  after: 'The wedge broke into the militia and stuck there. The prince\'s cavalry came around both flanks, and the Estonians ran for the far shore. The famous picture of knights crashing through the ice comes from a 1938 film. The border between Catholic and Orthodox still runs down the middle of that lake.',
};

export const ainjalut: Battle = {
  id: 'ainjalut', name: 'Ain Jalut', date: '3 September 1260', day: [9, 3], year: 1260, place: 'Jezreel Valley, Galilee', era: 'Mongol Invasions', men: 18,
  field: {
    size: 460, geo: [32.55, 35.357, 100, 5], relief: 0.35, biome: 'levant', sky: 'gold', hours: [6.8, 8.3], wind: 0.5, forest: 0.12, forestKind: ['olive', 'cypress'], bushes: 4, rocks: 2.4,
    edits: [{ t: 'level', at: [0, 20], r: 240, k: 0.8 }, { t: 'ridge', pts: [[118, -210], [106, -110], [118, -10]], w: 56, h: 15 }, { t: 'ridge', pts: [[-118, -210], [-106, -110], [-118, -10]], w: 56, h: 15 }],
    paint: [
      { t: 'river', pts: [[80, -230], [66, -140], [68, -40], [86, 60], [80, 230]], w: 3.4, d: 0.5, shallow: true }, { t: 'road', pts: [[20, -230], [24, -100], [-14, 20], [-20, 230]], w: 5 }, { t: 'wood', poly: [[70, -150], [96, -156], [98, -60], [74, -56]], n: 40, kind: 'olive' }, { t: 'wood', poly: [[-70, -150], [-96, -156], [-98, -60], [-74, -56]], n: 40, kind: 'olive' }, { t: 'crop', poly: [[-90, 30], [-26, 26], [-24, 110], [-100, 116]], crop: 'stubble' },
    ],
  },
  sides: [
    {
      name: 'The Mamluks', short: 'Mamluks', color: '#c08a2c', flag: 'mamluk', music: 'saracen',
      units: [
        mine('bai', 'Vanguard of Baibars', 'mamluk', 100, 0, -40, 25, { leader: { name: 'Baibars', look: 'baibars' }, note: 'Sold as a slave at fourteen. He has asked for the hard job.' }), mine('qut', 'Guard of Sultan Qutuz', 'mamluk', 110, 0, -150, 28, { leader: { name: 'Qutuz', look: 'mamluk' } }), mine('e1', 'Bahri emirs', 'mamluk', 90, 40, -110, 23), mine('e2', 'Muizzi emirs', 'mamluk', 90, -40, -110, 23), mine('e3', 'Syrian emirs', 'ayyubid', 100, 60, -150, 25), mine('e4', 'Egyptian emirs', 'ayyubid', 100, -60, -150, 25),
        mine('ft', 'Egyptian foot', 'saracen', 140, 0, -84, 35), mine('bow', 'Archers', 'saracenbow', 90, 0, -66, 45),
      ],
      play: {
        who: 'Sultan Qutuz and Baibars', goal: { kind: 'kill', unit: 'kit' }, time: 230,
        task: 'Kill Kitbuqa.',
        brief: 'Baghdad has fallen, and Aleppo and Damascus. The Mongols have never lost a war. Their envoys asked for your surrender, so you cut them in half. Baibars knows this valley and its hills. Kitbuqa does not, and he always chases what runs.',
        tip: 'Show him a small force in the valley and keep the rest behind the ridges. Then shut the door.',
        zone: [[-170, -200, 170, -20]],
        start: { bai: plan(hold()), qut: plan(hold()), e1: plan(hold()), e2: plan(hold()), e3: plan(hold()), e4: plan(hold()), ft: plan(hold()), bow: plan(hold()) },
        best: { bai: plan(hold(start, [0, -104]), 0, -40, 25), qut: plan(charge(once('ft', 'fights')), 0, -170, 28), e1: plan(charge(at(34), [60, -20]), 118, -70, 18), e2: plan(charge(at(34), [-60, -20]), -118, -70, 18), e3: plan(charge(at(40)), 116, -110, 18), e4: plan(charge(at(40)), -116, -110, 18), ft: plan(hold(), 0, -128, 40), bow: plan(hold(), 0, -114, 45) },
      },
    },
    {
      name: 'The Mongols', short: 'Mongols', color: '#4a6a8c', flag: 'mongol', banners: { geo: 'georgia' }, music: 'steppe',
      units: [
        theirs('kit', 'Kitbuqa\'s guard', 'mongolheavy', 90, 0, 110, 23, { leader: { name: 'Kitbuqa', look: 'kitbuqa' }, note: 'A Christian, as it happens.' }, charge(at(26))), theirs('h1', 'Baydar\'s heavy horse', 'mongolheavy', 100, 40, 84, 25, charge(at(12))), theirs('h2', 'Naiman heavy horse', 'mongolheavy', 100, -40, 84, 25, charge(at(12))),
        theirs('b1', 'Horse archers of Gaza', 'mongolbow', 110, 60, 50, 22, skirmish(at(1)), charge(at(80))), theirs('b2', 'Horse archers of Baalbek', 'mongolbow', 110, -60, 50, 22, skirmish(at(1)), charge(at(80))), theirs('b3', 'Horse archers of Damascus', 'mongolbow', 110, 0, 50, 22, skirmish(at(1)), charge(at(70))), theirs('geo', 'Georgians and Armenians', 'hungarian', 80, 0, 134, 20, charge(at(40))),
      ],
      play: {
        who: 'Kitbuqa Noyan', goal: { kind: 'rout', share: 0.7 }, rules: [{ kind: 'keep', unit: 'kit' }], time: 230,
        task: 'Break the Mamluk army.',
        brief: 'Hülegü has taken most of the army home to choose a new khan and left you ten thousand men to hold Syria. A slave army has come up from Egypt. They ride like your people, because most of them are from the same steppe. The hills on both sides are very quiet.',
        tip: 'You can shoot from further away than they can charge. Look at the ridges before you ride between them.',
        zone: [[-160, 20, 160, 180]],
        start: { kit: plan(hold()), h1: plan(hold()), h2: plan(hold()), b1: plan(hold()), b2: plan(hold()), b3: plan(hold()), geo: plan(hold()) },
        best: { kit: plan(hold(), 0, 160, 23), h1: plan(charge(at(80)), 50, 80, 25), h2: plan(charge(at(80)), -50, 80, 25), b1: plan(skirmish(), 44, 24, 22), b2: plan(skirmish(), -44, 24, 22), b3: plan(skirmish(), 0, 24, 22), geo: plan(charge(at(90)), 0, 110, 20) },
      },
    },
  ],
  numbers: 'Ten to twenty thousand on each side, with the Mamluks somewhat stronger.',
  after: 'Baibars teased the Mongols up the valley for hours and then ran. Kitbuqa followed with everything he had, and the Mamluks rode down from both sides. They nearly lost it anyway, until Qutuz threw off his helmet and charged so his men could see his face. Kitbuqa was taken and beheaded. Baibars murdered Qutuz on the way home and ruled Egypt for seventeen years.',
};

export const hakata: Battle = {
  id: 'hakata', name: 'Hakata Bay', date: '19 November 1274', day: [11, 19], year: 1274, place: 'Hakata, Kyushu, Japan', era: 'Mongol invasions of Japan', men: 10,
  field: {
    size: 480, geo: [33.583, 130.36, 340, 5], relief: 0.3, biome: 'japanfall', earthy: true, sky: 'grey', hours: [13.5, 17.2], skies: [{ h: 13.5, sky: 'grey' }, { h: 15.5, sky: 'grey', k: 0.85 }, { h: 17.1, sky: 'dusk', k: 0.95, low: 0.4 }], haze: 2.2, wind: 0.7, forest: 0.4, forestKind: ['pine', 'maple'], bushes: 5, rocks: 1,
    edits: [{ t: 'level', at: [0, 20], r: 260, k: 0.88 }, { t: 'hill', at: [112, -36], r: 54, h: 14, flat: 0.2 }, { t: 'hill', at: [-20, -96], r: 70, rz: 40, h: 11, flat: 0.25 }, { t: 'ridge', pts: [[-220, 84], [-60, 78], [80, 82], [220, 76]], w: 14, h: 2.6 }],
    paint: [
      { t: 'sea', edge: 'n', at: 138, wob: 8, beach: 48 }, { t: 'road', pts: [[-6, 60], [-14, 0], [-60, -70], [-70, -140], [-50, -240]], w: 4.5 }, { t: 'mud', poly: [[14, 18], [96, 14], [100, 58], [10, 60]] }, { t: 'river', pts: [[-116, 150], [-112, 70], [-124, -20], [-150, -120], [-140, -240]], w: 7, d: 0.9, shallow: true }, { t: 'crop', poly: [[-96, -56], [-24, -60], [-20, 4], [-92, 8]], crop: 'stubble' }, { t: 'crop', poly: [[40, -160], [130, -156], [126, -90], [44, -94]], crop: 'stubble' }, { t: 'crop', poly: [[20, -40], [70, -44], [72, 6], [24, 8]], crop: 'plough' },
      { t: 'wood', poly: [[-90, 70], [-30, 66], [-26, 88], [-88, 92]], n: 90, kind: 'pine' }, { t: 'wood', poly: [[100, 66], [190, 62], [188, 88], [104, 90]], n: 90, kind: 'pine' }, { t: 'wood', poly: [[150, -120], [230, -130], [230, 20], [168, 24]], n: 60, kind: 'maple' },
      ...houses('japan', [-160, 20, 10, 6, 9, 3], [-178, 4, 80, 6, 10, 3], [-150, 44, 100, 5, 8, 2.8], [-186, 32, 20, 6, 9, 3], [-166, -20, 5, 6, 10, 3], [-200, 12, 60, 5, 8, 2.8]), ...props('fire', [-160, 22], [-184, 34]), ...houses('japan', [-52, -196, 90, 8, 14, 4], [-84, -206, 10, 6, 9, 3]), ...props('shrine', [-28, -190, 0]), { t: 'fence', pts: [[-100, -174], [-20, -178]], style: 'picket' },
      ...props('junk', [20, 214, 20], [-60, 226, 195], [96, 222, 10], [172, 212, 170], [-150, 232, 5]), ...props('boat', [-40, 158, 95], [-14, 162, 84], [30, 160, 92], [58, 164, 80], [90, 160, 98], [128, 158, 88]),
    ],
  },
  sides: [
    {
      name: 'The warriors of Kyushu', short: 'Samurai', color: '#3b4f86', flag: 'shoni', banners: { sue: 'takezaki', kik: 'kikuchi', oto: 'otomo' }, music: 'japan',
      units: [
        mine('sho', 'Shoni Kagesuke\'s riders', 'bushi', 84, -10, -40, 28, { leader: { name: 'Shoni Kagesuke', look: 'samuraibow' }, note: 'He is in command, as far as anybody is. Every family has come with its own men and its own idea of when to start.' }), mine('kik', 'Kikuchi Takefusa\'s riders', 'bushi', 70, -70, -44, 25), mine('sue', 'The men of Higo', 'bushi', 40, 54, -44, 16, { leader: { name: 'Takezaki Suenaga', look: 'samuraibowB' }, note: 'Suenaga has five followers and a lawsuit at home. He intends to be first, with witnesses.' }), mine('oto', 'Otomo Yoriyasu\'s riders', 'bushi', 64, 110, -56, 22),
        mine('re1', 'Retainers on foot', 'retainer', 120, -50, -84, 32), mine('re2', 'Second band of retainers', 'retainer', 110, 26, -88, 30), mine('shi', 'Shiroishi Michiyasu', 'bushi', 40, -30, -214, 14, { arrive: 95, fixed: true, note: 'He comes from Hizen with a hundred riders, late.', ai: [charge(start)] }),
      ],
      play: {
        who: 'Shoni Kagesuke, deputy of Dazaifu', goal: { kind: 'hold', zone: [-20, -84, 34], t: 230 }, time: 232,
        task: 'Hold the road to Dazaifu until nightfall.',
        brief: 'You sent out a boy with a humming arrow to open the battle in the proper way, and the enemy laughed. They do not call out their names. They come in blocks to the sound of drums and gongs, with poisoned arrows, and they throw iron pots that burst. Behind you is the road to Dazaifu, the government of the west. The sun goes down in a few hours, and they will not want to sleep on this side of the water.',
        tip: 'A horse archer who stands still in front of them is dead. Shoot and ride away, let the men on foot hold the rise, and hit the end of their line when it has stretched itself out.',
        zone: [[-130, -200, 150, -20]],
        start: { sho: plan(charge()), kik: plan(charge(at(20))), sue: plan(charge()), oto: plan(charge(at(40))), re1: plan(advance(at(20))), re2: plan(advance(at(20))) },
        best: { sho: plan(skirmish(), -30, -30, 28), kik: plan(skirmish(), -96, -36, 24), sue: plan(charge(once('re2', 'fights')), 116, -60, 16), oto: plan(skirmish(), 84, -40, 22), re1: plan(hold(), -44, -72, 34), re2: plan(hold(), 14, -74, 30) },
      },
    },
    {
      name: 'The army of Kublai Khan', short: 'Yuan', color: '#a8452e', flag: 'mongol', banners: { y1: 'yuan', y2: 'yuan', y3: 'goryeo', y4: 'yuan' }, music: 'steppe',
      units: [
        theirs('y1', 'Mongol and Han infantry', 'yuan', 140, -56, 74, 28, advance(at(4), [-46, -20])), theirs('y2', 'Infantry of Hong Dagu', 'yuan', 150, 4, 74, 30, { note: 'Men from Korea and northern China, most of whom did not ask to come.' }, advance(at(8), [0, -20])), theirs('y3', 'Goryeo infantry', 'yuan', 120, 66, 74, 26, { leader: { name: 'Kim Bang-gyeong', look: 'kitbuqa' } }, advance(at(12), [50, -20])),
        theirs('b1', 'Archers', 'yuanbow', 110, -26, 98, 36, { note: 'Their short bows shoot twice as far as the long Japanese ones.' }, advance(at(8), [-26, 10])), theirs('b2', 'Archers of the left', 'yuanbow', 100, 40, 98, 34, advance(at(12), [30, 10])), theirs('bo', 'Bomb throwers', 'bombs', 12, 2, 60, 3, { note: 'Iron shells full of powder. Nobody in Japan has ever heard one go off.' }),
        theirs('cav', 'Liu Fuxiang\'s riders', 'mongolheavy', 48, 112, 84, 18, { leader: { name: 'Liu Fuxiang', look: 'mongolheavy' }, note: 'A tall man with a long beard. Shoni Kagesuke will put an arrow in him.' }, charge(at(30), [120, 0])), theirs('y4', 'Second landing', 'yuan', 110, 80, 128, 24, { arrive: 70, fixed: true, ai: [advance(start, [40, 0])] }),
      ],
      play: {
        who: 'Hong Dagu and Liu Fuxiang', goal: { kind: 'take', zone: [-20, -84, 34], t: 230 }, time: 232,
        task: 'Take the rise above the road to Dazaifu.',
        brief: 'The Khan wrote to the king of Japan five times and got no answer. So Korea was made to build nine hundred ships in six months, and here you are, on a cold beach in November with three armies that speak three languages. The local warriors ride at you one at a time, shouting something. They are very good shots and very brave, and they do not seem to be under anybody\'s orders.',
        tip: 'They want single combat, so do not give it to them. Keep the blocks together with the archers right behind, and let the bombs frighten the horses.',
        zone: [[-104, 44, 160, 110]],
        start: { y1: plan(advance()), y2: plan(advance(at(30))), y3: plan(advance(at(60))), b1: plan(hold()), b2: plan(hold()), bo: plan(hold()), cav: plan(charge()) },
        best: { y1: plan(advance(at(2), [-40, -40]), -46, 62, 28), y2: plan(advance(at(2), [-4, -40]), 4, 62, 30), y3: plan(advance(at(2), [36, -40]), 54, 62, 26), b1: plan(advance(at(2), [-26, -6]), -24, 86, 36), b2: plan(advance(at(2), [26, -6]), 32, 86, 34), bo: plan(hold(), 4, 48, 3), cav: plan(hold(once('y3', 'fights'), [70, -30]), 104, 70, 18) },
      },
    },
  ],
  numbers: 'The fleet carried 25,000 to 30,000 men, and nobody knows how many of them landed here. The Japanese had perhaps 5,000. Neither side wrote down a loss that historians believe.',
  after: 'The warriors were pushed back from the beach and through the pines, and Hakata burned. Then it got dark, the generals argued, the army was short of arrows, and it went back to its ships. By morning the fleet was gone. A storm caught it on the way home. Suenaga had an arrow in his leg and no witnesses that counted, so he sold his horses to travel to Kamakura and ask for his reward. He got it, and had the whole thing painted on a scroll, which is how we know what the bombs looked like.',
};

export const mohi: Battle = {
  id: 'mohi', name: 'Mohi', date: '11 April 1241', day: [4, 11], year: 1241, place: 'Sajó River, Hungary', era: 'Mongol Invasions', men: 25,
  field: {
    size: 460, geo: [47.985, 20.93, 270, 5], relief: 0.2, biome: 'meadow', sky: 'sunrise', hours: [5.5, 8], skies: [{ h: 5.5, sky: 'dawn', k: 0.9 }, { h: 6.4, sky: 'sunrise' }], wind: 0.4, forest: 0.18, forestKind: ['poplar', 'willow', 'oak'], bushes: 3, rocks: 0.2,
    edits: [{ t: 'level', at: [0, 0], r: 250, k: 0.9 }],
    paint: [
      { t: 'river', pts: [[-240, -10], [-150, -22], [-60, -6], [0, -14], [70, -4], [150, -20], [240, -8]], w: 17, d: 2.4, fords: [[140, -18, 13]] }, { t: 'road', pts: [[4, -230], [0, -60], [0, 20], [-6, 110], [4, 230]], w: 6 }, { t: 'bridge', from: [0, -28], to: [0, 0], w: 8, style: 'wood' },
      { t: 'wagons', pts: [[-70, 92], [-24, 80], [30, 80], [78, 92], [92, 140], [70, 184], [-66, 184], [-90, 140], [-70, 92]], gaps: [[0, 80, 9], [0, 184, 8], [91, 138, 7]], style: '' }, ...[[-40, 130], [-20, 150], [20, 134], [44, 152], [-52, 156], [0, 166], [56, 126]].map(([x, z], i) => ({ t: 'prop' as const, at: [x, z] as [number, number], kind: i % 2 ? 'tentround' : 'tent', rot: i * 40 })),
      { t: 'marsh', poly: [[-200, 8], [-120, 2], [-116, 28], [-196, 36]] }, { t: 'trees', at: [[-90, 14], [-40, 12], [60, 16], [100, 10], [170, 6], [-160, -44], [80, -30]], kind: 'willow' },
    ],
  },
  sides: [
    {
      name: 'The Mongols', short: 'Mongols', color: '#4a6a8c', flag: 'mongol', music: 'steppe',
      units: [
        mine('batu', 'Batu Khan\'s guard', 'mongolheavy', 90, 0, -96, 23, { leader: { name: 'Batu', look: 'mongolheavy' }, note: 'Grandson of Genghis.' }), mine('h1', 'Heavy horse', 'mongolheavy', 100, 40, -96, 25), mine('h2', 'Heavy horse of Subutai', 'mongolheavy', 100, 100, -96, 25, { note: 'The best general alive. He has found another way across.' }), mine('b1', 'Archers of Shiban', 'mongolbow', 110, -40, -60, 22), mine('b2', 'Archers of Boroldai', 'mongolbow', 110, 20, -60, 22), mine('b3', 'Kipchak horse archers', 'mongolbow', 110, 80, -60, 22),
      ],
      play: {
        who: 'Subutai and Batu Khan', goal: { kind: 'rout', share: 0.7 }, time: 260,
        task: 'Destroy the Hungarian army.',
        brief: 'King Béla has the largest army in Europe camped on the far bank inside a ring of wagons, so tight that the tent ropes tangle. The only bridge leads straight to him and it is held. Upstream, to your left, the river can be waded.',
        tip: 'A bridge is a good place to keep someone busy.',
        zone: [[-150, -180, 190, -40]],
        start: { batu: plan(hold()), h1: plan(hold()), h2: plan(hold()), b1: plan(hold()), b2: plan(hold()), b3: plan(hold()) },
        best: { batu: plan(charge(at(64)), 0, -100, 23), h1: plan(charge(at(10), [140, -18], [110, 60]), 130, -84, 14), h2: plan(charge(start, [140, -18], [120, 60]), 144, -60, 14), b1: plan(skirmish(), -30, -46, 22), b2: plan(skirmish(), 20, -46, 22), b3: plan(charge(at(4), [140, -18], [90, 70]), 160, -80, 14) },
      },
    },
    {
      name: 'Hungary', short: 'Hungary', color: '#a8322c', flag: 'hungary', banners: { tem: 'templar' }, music: 'medieval',
      units: [
        theirs('bela', 'King Béla\'s household', 'hungarian', 90, 0, 124, 23, { leader: { name: 'King Béla', look: 'hungarian' } }, charge(near(70))), theirs('kal', 'Knights of Prince Kálmán', 'hungarian', 100, -24, 44, 25, { note: 'He heard the noise at the bridge and rode there in the dark.' }, charge(near(60))), theirs('ug', 'Knights of Archbishop Ugrin', 'hungarian', 100, 30, 44, 25, charge(near(60))), theirs('tem', 'Templars of Hungary', 'templar', 50, 0, 60, 13, charge(near(50))),
        theirs('f1', 'Infantry at the bridge', 'hungfoot', 150, 0, 22, 30, hold(start)), theirs('f2', 'Infantry of Esztergom', 'hungfoot', 150, -40, 106, 30, advance(at(60), [-30, 60])), theirs('f3', 'Infantry of Buda', 'hungfoot', 150, 40, 106, 30, advance(at(50), [40, 60])), theirs('xb', 'Crossbows', 'crossbow', 100, 0, 34, 50, hold(start)),
      ],
      play: {
        who: 'Béla IV of Hungary', goal: { kind: 'last', t: 230 }, time: 232,
        task: 'Still have an army when help comes.',
        brief: 'An escaped slave swam over to warn you: they mean to take the bridge before dawn. Your barons do not like you and your camp is a trap of ropes and wagons. The enemy is faster than you and shoots further. Do not lose the whole kingdom in one morning.',
        tip: 'The river has more than one crossing. Someone should be watching the shallow part.',
        zone: [[-150, 10, 190, 176]],
        start: { bela: plan(hold(), 1, 128), kal: plan(hold(), -37, 126), ug: plan(hold(), 40, 126), tem: plan(hold(), 0, 150), f1: plan(hold(), 0, 100, 30), f2: plan(hold(), -46, 112), f3: plan(hold(), 46, 112), xb: plan(hold(), 0, 114, 50) },
        best: { bela: plan(charge(near(60)), 20, 90, 23), kal: plan(charge(near(56)), 90, 44, 25), ug: plan(charge(near(56)), 120, 60, 25), tem: plan(charge(near(50)), 60, 60, 13), f1: plan(hold(), 0, 14, 26), f2: plan(hold(), 130, 12, 30), f3: plan(hold(), 146, 30, 30), xb: plan(hold(), 30, 24, 50) },
      },
    },
  ],
  numbers: 'Around 25,000 Hungarians against a somewhat smaller or equal Mongol force. More than half the Hungarians were killed.',
  after: 'Batu took the bridge at dawn with stone throwers while Subutai crossed further along. By morning the camp was ringed. The Mongols left one gap open on purpose, and shot the men who ran through it for thirty miles. A quarter of Hungary died that year. Then the Great Khan drank himself to death in Mongolia, and the army turned around and went home to vote.',
};

export const stirling: Battle = {
  id: 'stirling', name: 'Stirling Bridge', date: '11 September 1297', day: [9, 11], year: 1297, place: 'River Forth, Scotland', era: 'Scottish Wars of Independence', men: 8,
  field: {
    size: 420, geo: [56.13, -3.935, 215, 3.4], relief: 0.3, biome: 'green', sky: 'overcast', hours: [10.5, 12.5], wind: 0.5, forest: 0.35, forestKind: ['birch', 'oak', 'pine'], bushes: 3, rocks: 0.8,
    edits: [{ t: 'level', at: [0, 30], r: 250, k: 0.92 }, { t: 'hill', at: [30, -178], r: 110, h: 20, flat: 0.2 }], bumps: 0.6,
    paint: [
      { t: 'river', pts: [[-240, 0], [-170, 40], [-90, 60], [-40, 40], [0, 34], [50, 44], [110, 66], [170, 36], [240, -10]], w: 21, d: 2.8 }, { t: 'bridge', from: [0, 18], to: [0, 51], w: 5.5, style: 'wood', rise: 0.5 }, { t: 'road', pts: [[60, -210], [16, -150], [-4, -70], [0, -10], [0, 16]], w: 4.5 }, { t: 'road', pts: [[0, 52], [6, 110], [-10, 210]], w: 6 },
      { t: 'mud', poly: [[-150, -40], [-16, -34], [-12, 20], [-60, 40], [-140, 30]] }, { t: 'mud', poly: [[16, -34], [150, -44], [150, 30], [80, 46], [14, 22]] }, { t: 'trees', at: [[-120, -90], [120, -96], [-150, 86], [90, 96], [150, 80]], kind: 'birch' }, { t: 'house', at: [-60, 120], w: 6, l: 9, h: 2.6, rot: 12, style: 'hall' }, { t: 'house', at: [70, 140], w: 5, l: 8, h: 2.5, rot: -30, style: 'hall' },
    ],
  },
  sides: [
    {
      name: 'Scotland', short: 'Scots', color: '#2c5fa8', flag: 'scotland', banners: { mor: 'moray' }, music: 'scots',
      units: [
        mine('wal', 'Wallace\'s men', 'schiltron', 140, 20, -100, 28, { leader: { name: 'William Wallace', look: 'wallace' }, note: 'Wanted for murder in Lanark.' }), mine('mor', 'Moray\'s men', 'schiltron', 140, -20, -100, 28, { note: 'Andrew Moray took back the whole north this summer.' }), mine('s3', 'Spearmen of Fife', 'schiltron', 130, 60, -100, 26), mine('s4', 'Spearmen of Lennox', 'schiltron', 130, -60, -100, 26), mine('bow', 'Archers of Selkirk', 'scotarcher', 60, 0, -76, 30), mine('hor', 'A few horsemen', 'scotcav', 40, 96, -90, 10),
      ],
      play: {
        who: 'William Wallace and Andrew Moray', goal: { kind: 'rout', share: 0.42 }, time: 230,
        task: 'Destroy whoever crosses the bridge.',
        brief: 'The English have to cross a wooden bridge two horses wide, onto a boggy meadow with the river looped around it. They think you will wait politely until all of them are over. You are standing on dry ground at the foot of a crag, watching them count off.',
        tip: 'Too soon and the rest stay safe on the far bank. Too late and there are too many. Cut them off from the bridge itself.',
        zone: [[-110, -170, 120, -64]],
        start: { wal: plan(hold()), mor: plan(hold()), s3: plan(hold()), s4: plan(hold()), bow: plan(hold()), hor: plan(hold()) },
        best: { wal: plan(charge(at(74)), 26, -84, 28), mor: plan(charge(at(74)), -26, -84, 28), s3: plan(charge(at(68), [24, 6]), 64, -80, 18), s4: plan(charge(at(68), [-24, 6]), -64, -80, 18), bow: plan(advance(at(60), [0, -50]), 0, -70, 30), hor: plan(charge(at(80)), 100, -80, 10) },
      },
    },
    {
      name: 'England', short: 'English', color: '#b0342b', flag: 'england', banners: { war: 'warenne' }, music: 'medieval',
      units: [
        theirs('cre', 'Knights of Cressingham', 'englishknight', 80, 0, 84, 8, { leader: { name: 'Hugh Cressingham', look: 'englishknight' }, note: 'The treasurer. He is worried about what all this costs.' }, advance(at(2), [0, 60], [0, 8], [0, -28])),
        theirs('e1', 'Foot of Durham', 'englishfoot', 130, 3, 115, 14, advance(at(8), [0, 60], [0, 6], [20, -20])), theirs('wel', 'Welsh archers', 'longbow', 90, 0, 129, 14, advance(at(22), [0, 60], [0, 6], [-20, -14])), theirs('e2', 'Foot of Yorkshire', 'englishfoot', 130, 0, 144, 14, advance(at(36), [0, 60], [0, 6], [-30, -18])),
        theirs('e3', 'Foot of Lancashire', 'englishfoot', 130, 30, 126, 18, advance(at(70), [0, 60], [0, 8])), theirs('e4', 'Foot of Northumberland', 'englishfoot', 130, -30, 126, 18, advance(at(95), [0, 60], [0, 8])), theirs('war', 'Knights of Earl Warenne', 'englishknight', 80, 0, 170, 16, { note: 'The Earl overslept.' }, hold(start)),
      ],
      play: {
        who: 'John de Warenne, Earl of Surrey', goal: { kind: 'take', zone: [0, -50, 26], t: 250 }, time: 252,
        task: 'Cross the bridge and take the ground beyond it.',
        brief: 'One bridge, two horses wide. A knight who knows the river says there is a ford upstream where sixty could cross together. The treasurer says you have wasted enough of the king\'s money and should get on with it. The Scots are only peasants with long sticks.',
        tip: 'The first men over have to hold a space for the rest. Longbows can shoot across the river from your own bank.',
        zone: [[-110, 58, 110, 190]],
        start: { cre: plan(hold()), e1: plan(hold()), wel: plan(hold()), e2: plan(hold()), e3: plan(hold()), e4: plan(hold()), war: plan(hold()) },
        best: { cre: plan(charge(start, [0, 60], [0, 8], [0, -40]), 0, 70, 6), e1: plan(advance(at(2), [0, 58], [0, 6], [0, -20]), 0, 90, 10), e2: plan(advance(at(8), [0, 58], [0, 6], [26, -16]), 14, 92, 10), wel: plan(hold(), -46, 66, 45), e3: plan(advance(at(16), [0, 58], [0, 6], [-26, -16]), -14, 92, 10), e4: plan(advance(at(26), [0, 58], [0, 6], [0, -30]), 0, 116, 10), war: plan(charge(at(50), [0, 58], [0, 6], [0, -40]), 0, 140, 6) },
      },
    },
  ],
  numbers: 'About 6,000 Scots against 9,000 English. Those already across were lost, a few thousand men. Moray was badly wounded and died of it.',
  after: 'They waited until about half the English had crossed, then charged down the causeway and seized the end of the bridge. Nobody could go forward or back. Warenne watched from the other side, had the bridge burned and rode for Berwick without stopping. The Scots skinned Cressingham, and Wallace is said to have made a sword belt out of him.',
};

export const bannockburn: Battle = {
  id: 'bannockburn', name: 'Bannockburn', date: '24 June 1314', day: [6, 24], year: 1314, place: 'Near Stirling, Scotland', era: 'Scottish Wars of Independence', men: 9,
  field: {
    size: 440, geo: [56.092, -3.915, 70, 4], relief: 0.3, biome: 'green', sky: 'dawn', hours: [5.2, 7.5], wind: 0.4, forest: 0.4, forestKind: ['birch', 'oak'], bushes: 3, rocks: 0.4,
    edits: [{ t: 'level', at: [0, 40], r: 260, k: 0.88 }, { t: 'tilt', dir: 180, from: 30, to: 170, h: 13 }], bumps: 0.7,
    paint: [
      { t: 'river', pts: [[240, -60], [150, -52], [96, -26], [84, 20], [96, 80], [84, 150], [100, 240]], w: 8, d: 1.6 }, { t: 'river', pts: [[-240, -44], [-150, -40], [-98, -16], [-90, 30], [-86, 90], [-104, 160], [-90, 240]], w: 9, d: 1.7 }, { t: 'marsh', poly: [[-80, 168], [80, 164], [90, 230], [-86, 230]] }, { t: 'mud', poly: [[-80, 116], [78, 112], [80, 164], [-80, 168]] },
      { t: 'wood', poly: [[-210, -220], [210, -220], [210, -120], [90, -112], [-20, -120], [-110, -110], [-210, -124]], n: 36, kind: 'birch' }, { t: 'trees', at: [[120, -50], [140, 30], [-130, -40], [-140, 60], [130, 110]], kind: 'birch' }, { t: 'road', pts: [[-220, -92], [-80, -86], [60, -90], [220, -84]], w: 5 },
    ],
  },
  sides: [
    {
      name: 'Scotland', short: 'Scots', color: '#c89a2a', flag: 'bruce', banners: { edw: 'annandale', mor: 'randolph', dou: 'douglas', kei: 'keith' }, music: 'scots',
      units: [
        mine('edw', 'Schiltron of Edward Bruce', 'schiltron', 150, -36, -66, 25), mine('mor', 'Schiltron of Moray', 'schiltron', 150, 0, -66, 25), mine('dou', 'Schiltron of Douglas', 'schiltron', 140, 36, -66, 24), mine('king', 'King Robert\'s own', 'schiltron', 150, 0, -100, 25, { leader: { name: 'Robert Bruce', look: 'bruce' }, note: 'Yesterday he split a knight\'s skull in single combat. He is annoyed about the axe.' }),
        mine('bow', 'Archers of Ettrick', 'scotarcher', 60, 64, -76, 20), mine('kei', 'Keith\'s light horse', 'scotcav', 60, 84, -90, 15), mine('small', 'The small folk', 'schiltron', 100, 0, -150, 30, { arrive: 100, note: 'Cooks, servants and latecomers waving bedsheets as flags.' }),
      ],
      play: {
        who: 'Robert the Bruce', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Break the English army.',
        brief: 'Edward has brought the biggest army ever seen in Scotland, and last night he camped it on a patch of wet ground between two streams. There is hardly room to turn a horse. Your men are on foot with twelve-foot spears and have been practising one thing: walking forward without breaking up.',
        tip: 'Close the open end while they are still squeezed. Someone has to deal with the archers.',
        zone: [[-110, -112, 120, -34]],
        start: { edw: plan(hold()), mor: plan(hold()), dou: plan(hold()), king: plan(hold()), bow: plan(hold()), kei: plan(hold()), small: plan(hold()) },
        best: { edw: plan(shaped(advance(), 'square'), -40, -40, 22), mor: plan(shaped(advance(), 'square'), -4, -40, 22), dou: plan(shaped(advance(), 'square'), 32, -40, 22), king: plan(advance(at(50)), 0, -72, 25), bow: plan(skirmish(), 52, -60, 20), kei: plan(charge(at(50), [66, 40]), 80, -60, 10), small: plan(charge(), 0, -100, 30) },
      },
    },
    {
      name: 'England', short: 'English', color: '#b0342b', flag: 'england', banners: { glo: 'clare', hen: 'bohun' }, music: 'medieval',
      units: [
        theirs('glo', 'Vanguard of Gloucester', 'englishknight', 100, 0, 38, 25, { note: 'He quarrelled with the king last night about whether to rest. He is out to prove something.' }, charge(at(6))), theirs('hen', 'Knights of Hereford', 'englishknight', 100, 36, 60, 20, charge(at(14))), theirs('edk', 'Edward II and his household', 'englishknight', 90, -30, 76, 20, { leader: { name: 'Edward II', look: 'englishknight' } }, charge(at(40))),
        theirs('f1', 'Foot of Yorkshire', 'englishfoot', 150, 0, 92, 30, advance(at(18))), theirs('f2', 'Foot of the Midlands', 'englishfoot', 150, 38, 96, 30, advance(at(22))), theirs('f3', 'Welsh foot', 'englishfoot', 150, -40, 102, 30, advance(at(26))), theirs('f4', 'Foot of Lincolnshire', 'englishfoot', 140, 0, 122, 34, advance(at(40))), theirs('lb1', 'Longbows of Cheshire', 'longbow', 100, 54, 80, 25, advance(at(20), [60, 16])), theirs('lb2', 'Longbows of the March', 'longbow', 90, -20, 136, 30, advance(at(60))),
      ],
      play: {
        who: 'Edward II of England', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Break the Scottish spearmen.',
        brief: 'You have twice their numbers and nowhere to put them. The streams on both sides are steep and the ground behind is a bog. The Scots have just walked out of the trees and knelt down. You think they are begging for mercy. They are praying.',
        tip: 'Spears stop horses. Arrows stop spears. Your archers are at the back, where they can hit your own knights.',
        zone: [[-78, 6, 78, 156]],
        start: { glo: plan(hold()), hen: plan(hold()), edk: plan(hold()), f1: plan(hold()), f2: plan(hold()), f3: plan(hold()), f4: plan(hold()), lb1: plan(hold()), lb2: plan(hold()) },
        best: { glo: plan(charge(at(100)), 40, 50, 18), hen: plan(charge(at(100)), -44, 50, 18), edk: plan(charge(at(110)), 0, 96, 20), f1: plan(hold(), 0, 32, 40), f2: plan(hold(), 44, 34, 40), f3: plan(hold(), -44, 34, 40), f4: plan(advance(at(80)), 0, 66, 34), lb1: plan(advance(), 24, 10, 40), lb2: plan(advance(), -24, 10, 40) },
      },
    },
  ],
  numbers: 'About 7,000 Scots against 15,000 to 18,000 English. Thirty-four barons and hundreds of knights died, along with thousands of foot soldiers.',
  after: 'The spear rings walked forward and pushed the English into their own rear ranks until the streams filled with bodies. Keith\'s horsemen scattered the archers. When a crowd of servants appeared over the hill cheering, the English took them for a second army and ran. Edward galloped sixty miles to Dunbar. Scotland stayed a separate kingdom for another three centuries.',
};

export const agincourt: Battle = {
  id: 'agincourt', name: 'Agincourt', date: '25 October 1415', day: [10, 25], year: 1415, place: 'Azincourt, France', era: 'Hundred Years\' War', men: 9,
  field: {
    size: 420, geo: [50.463, 2.141, 330, 3], relief: 0.3, biome: 'autumn', sky: 'grey', hours: [11, 13.5], skies: [{ h: 11, sky: 'grey', k: 1.25 }], wind: 0.4, forest: 0.6, forestKind: ['autumn', 'oak'], bushes: 1.5, rocks: 0.1,
    edits: [{ t: 'level', at: [0, 0], r: 230, k: 0.85 }],
    paint: [
      { t: 'crop', poly: [[-96, -90], [96, -90], [106, 120], [-106, 120]], crop: 'plough' }, { t: 'mud', poly: [[-90, -34], [-20, -40], [40, -34], [92, -38], [96, 60], [30, 68], [-40, 62], [-94, 66]] }, { t: 'road', pts: [[-40, -210], [-30, -100], [-120, -60], [-210, -50]], w: 4 },
      { t: 'wood', poly: [[84, -120], [130, -130], [210, -120], [210, 130], [120, 130], [96, 40], [88, -40]], n: 40, kind: 'autumn' }, { t: 'wood', poly: [[-84, -120], [-130, -130], [-210, -120], [-210, 130], [-120, 130], [-96, 40], [-88, -40]], n: 40, kind: 'autumn' }, { t: 'stakes', pts: [[-86, -44], [-30, -46]] }, { t: 'stakes', pts: [[30, -46], [86, -44]] },
      { t: 'prop', at: [-10, -160], kind: 'cart', rot: 10 }, { t: 'prop', at: [6, -168], kind: 'cart', rot: -14 }, { t: 'prop', at: [22, -160], kind: 'cart', rot: 30 }, { t: 'house', at: [-60, -186], w: 6, l: 9, h: 2.7, rot: 14, style: 'frame' }, { t: 'house', at: [60, 184], w: 6, l: 10, h: 2.7, rot: -10, style: 'frame' },
    ],
  },
  sides: [
    {
      name: 'England', short: 'English', color: '#b0342b', flag: 'henry', banners: { yor: 'york', cam: 'camoys', lb3: 'erpingham' }, music: 'medieval',
      units: [
        mine('hen', 'King Henry\'s men-at-arms', 'manatarms', 90, 0, -66, 23, { leader: { name: 'Henry V', look: 'henry' }, note: 'Twenty-eight. He heard three masses this morning.' }), mine('yor', 'Men-at-arms of York', 'manatarms', 60, -26, -66, 15), mine('cam', 'Men-at-arms of Camoys', 'manatarms', 60, 26, -66, 15),
        mine('lb1', 'Archers, right', 'longbow', 170, -60, -56, 43, { note: 'Half of them have dysentery and have cut off their trousers.' }), mine('lb2', 'Archers, left', 'longbow', 170, 60, -56, 43), mine('lb3', 'Archers of Erpingham', 'longbow', 110, 0, -92, 37),
      ],
      play: {
        who: 'Henry V of England', goal: { kind: 'rout', share: 0.7 }, time: 300,
        task: 'Break the French army.',
        brief: 'You are cold, wet, hungry and a hundred miles from Calais. The whole nobility of France is standing between you and home, laughing. It rained all night on a field that was ploughed last week. The armour they are wearing weighs about as much as a child.',
        tip: 'Stand where the woods are closest together, behind the stakes, and let them walk to you through the mud.',
        zone: [[-86, -150, 86, 10]],
        start: { hen: plan(hold(), 0, 0, 23), yor: plan(hold(), -30, 0, 15), cam: plan(hold(), 30, 0, 15), lb1: plan(hold(), -62, 0, 40), lb2: plan(hold(), 62, 0, 40), lb3: plan(hold(), 0, -40, 37) },
        best: { hen: plan(hold(), 0, -62, 23), yor: plan(hold(), -23, -62, 15), cam: plan(hold(), 23, -62, 15), lb1: plan(hold(), -58, -52, 44), lb2: plan(hold(), 58, -52, 44), lb3: plan(hold(), 0, -78, 40) },
      },
    },
    {
      name: 'France', short: 'French', color: '#2f55a8', flag: 'france', banners: { v1: 'albret', v2: 'orleans', v3: 'bourbon', m1: 'bar', m2: 'alencon', gen: 'genoa' }, music: 'medieval',
      units: [
        theirs('v1', 'Vanguard of d\'Albret', 'frenchmaa', 170, 0, 74, 34, { leader: { name: 'Constable d\'Albret', look: 'frenchmaa' }, note: 'Everyone wanted to be in the front line, so nearly everyone is.' }, advance(at(16))), theirs('v2', 'Vanguard of Orléans', 'frenchmaa', 170, 36, 76, 34, advance(at(16))), theirs('v3', 'Vanguard of Bourbon', 'frenchmaa', 170, -36, 76, 34, advance(at(16))),
        theirs('kl', 'Mounted knights, left', 'frenchknight', 60, 74, 70, 15, charge(at(4))), theirs('kr', 'Mounted knights, right', 'frenchknight', 60, -74, 70, 15, charge(at(4))), theirs('m1', 'Main battle of Bar', 'frenchmaa', 160, 24, 110, 32, advance(at(50))), theirs('m2', 'Main battle of Alençon', 'frenchmaa', 160, -24, 110, 32, advance(at(50))), theirs('gen', 'Genoese crossbows', 'genoese', 80, 0, 136, 40, { note: 'Put at the back, because gentlemen do not need them.' }, advance(at(70))), theirs('rear', 'Rearguard on horseback', 'frenchknight', 80, 0, 160, 27, charge(at(150))),
      ],
      play: {
        who: 'Constable Charles d\'Albret', goal: { kind: 'rout', share: 0.75 }, time: 250,
        task: 'Destroy the English army.',
        brief: 'You wanted to starve them and wait. The princes want to win ransoms, and they outrank you. The field is a ploughed strip between two woods, soaked through. The English have planted sharp stakes in front of their archers. There are three of you to each of them, if you can get everybody to the same place.',
        tip: 'Get the crossbows out from the back. Mud slows the men in front, and then the men behind push.',
        zone: [[-90, 40, 90, 190]],
        start: { v1: plan(hold()), v2: plan(hold()), v3: plan(hold()), kl: plan(hold()), kr: plan(hold()), m1: plan(hold()), m2: plan(hold()), gen: plan(hold()), rear: plan(hold()) },
        best: { v1: plan(advance(at(6)), 0, 50, 26), v2: plan(advance(at(6)), 34, 50, 26), v3: plan(advance(at(6)), -34, 50, 26), kl: plan(charge(at(60)), 70, 60, 12), kr: plan(charge(at(60)), -70, 60, 12), m1: plan(advance(at(14)), 24, 76, 26), m2: plan(advance(at(14)), -24, 76, 26), gen: plan(advance(), 0, 44, 40), rear: plan(charge(at(80)), 0, 110, 20) },
      },
    },
  ],
  numbers: 'About 7,000 English, most of them archers, against perhaps 15,000 to 25,000 French. The French lost around 6,000 dead, the English a few hundred.',
  after: 'The cavalry was shot down at the stakes and its horses ran back through the marching knights. Men in full plate waded through knee-deep mud, arrived exhausted, and were pressed together so tightly they could not lift their arms. The archers dropped their bows and went in with mallets. Henry married the French king\'s daughter and died seven years later, before he could inherit.',
};

export const nagashino: Battle = {
  id: 'nagashino', name: 'Nagashino', date: '28 June 1575', day: [6, 28], year: 1575, place: 'Shitaragahara, Japan', era: 'Sengoku Period', men: 18,
  field: {
    size: 440, geo: [34.915, 137.545, 95, 3], relief: 0.35, biome: 'japan', sky: 'overcast', hours: [6, 9], wind: 0.4, forest: 0.7, forestKind: ['pine', 'oak'], bushes: 4, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 20], r: 230, k: 0.8 }, { t: 'tilt', dir: 180, from: 50, to: 150, h: 10 }, { t: 'tilt', dir: 0, from: 90, to: 190, h: 10 }],
    paint: [
      { t: 'river', pts: [[-230, 14], [-110, 4], [-20, 12], [80, 4], [230, 16]], w: 7, shallow: true }, { t: 'stakes', pts: [[-130, -30], [-40, -27], [50, -29], [130, -32]], style: 'palisade', gaps: [[-84, -29, 6], [0, -28, 6], [88, -30, 6]] }, { t: 'crop', poly: [[-140, 20], [-20, 20], [-18, 64], [-146, 66]], crop: 'reeds' }, { t: 'crop', poly: [[10, 18], [140, 22], [144, 62], [12, 64]], crop: 'reeds' },
      { t: 'mud', poly: [[-140, 16], [140, 16], [144, 30], [-144, 30]] }, { t: 'wood', poly: [[-220, -220], [220, -220], [220, -120], [80, -112], [-60, -118], [-220, -110]], n: 34, kind: 'pine' }, { t: 'wood', poly: [[150, -60], [220, -70], [220, 90], [160, 80]], n: 34, kind: 'pine' }, { t: 'wood', poly: [[-150, -60], [-220, -70], [-220, 90], [-160, 80]], n: 34, kind: 'pine' },
      { t: 'house', at: [120, 130], w: 6, l: 8, h: 2.6, rot: 10, style: 'japan' }, { t: 'house', at: [-130, 140], w: 6, l: 9, h: 2.6, rot: -24, style: 'japan' },
    ],
  },
  sides: [
    {
      name: 'Oda and Tokugawa', short: 'Oda', color: '#c08a1c', flag: 'oda', banners: { a1: 'shibata', a2: 'niwa', a3: 'hashiba', t1: 'sassa', t2: 'maeda', tok: 'tokugawa' }, music: 'japan',
      units: [
        mine('t1', 'Gunners of Sassa', 'teppo', 110, -44, -36, 37), mine('t2', 'Gunners of Maeda', 'teppo', 110, 0, -36, 37, { note: 'Three thousand guns. Nobody has ever put so many in one place.' }), mine('t3', 'Gunners of Nonomura', 'teppo', 110, 44, -36, 37), mine('a1', 'Spears of Shibata', 'ashigaru', 140, -50, -56, 35), mine('a2', 'Spears of Niwa', 'ashigaru', 140, 0, -56, 35), mine('a3', 'Spears of Hashiba', 'ashigaru', 140, 50, -56, 35),
        mine('nob', 'Oda Nobunaga\'s guard', 'samurai', 90, 0, -92, 23, { leader: { name: 'Oda Nobunaga', look: 'general' } }), mine('tok', 'Tokugawa samurai', 'samurai', 90, 100, -50, 23, { note: 'Ieyasu insisted on being first in line. He is always polite and always there.' }), mine('yum', 'Archers', 'yumi', 80, -96, -44, 27),
      ],
      play: {
        who: 'Oda Nobunaga', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Break the Takeda charge.',
        brief: 'The Takeda have the finest cavalry in Japan and have beaten everyone who stood in front of it. You have brought three thousand matchlocks and enough timber to build a fence. A gun takes as long to reload as a horse needs to cross the stream and reach you.',
        tip: 'The gunners need the fence in front of them and spears right behind them.',
        zone: [[-140, -110, 140, 6]],
        start: { t1: plan(hold(), -44, 2, 37), t2: plan(hold(), 0, 2, 37), t3: plan(hold(), 44, 2, 37), a1: plan(hold(), -50, -20, 35), a2: plan(hold(), 0, -56, 35), a3: plan(hold(), 50, -20, 35), nob: plan(hold()), tok: plan(hold(), 100, 0, 23), yum: plan(hold(), -96, 0, 27) },
        best: { t1: plan(hold(), -46, -31, 40), t2: plan(hold(), 0, -30, 40), t3: plan(hold(), 46, -32, 40), a1: plan(hold(), -60, -40, 36), a2: plan(hold(), 0, -40, 36), a3: plan(hold(), 66, -42, 36), nob: plan(advance(once('a2', 'fights')), 0, -58, 26), tok: plan(advance(once('a3', 'fights')), 96, -46, 23), yum: plan(hold(), -100, -36, 27) },
      },
    },
    {
      name: 'Takeda', short: 'Takeda', color: '#a8261f', flag: 'takeda', banners: { c1: 'yamagata', c2: 'naito', c3: 'baba', c4: 'sanada' }, music: 'japan',
      units: [
        theirs('c1', 'Horse of Yamagata', 'takeda', 90, 80, 76, 23, { note: 'Red armour. He told his lord this was a mistake.' }, charge(at(4))), theirs('c2', 'Horse of Naitō', 'takeda', 90, 20, 76, 23, charge(at(16))), theirs('c3', 'Horse of Baba', 'takeda', 90, -80, 76, 23, charge(at(28))), theirs('c4', 'Horse of Sanada', 'takeda', 90, -24, 76, 23, charge(at(40))),
        theirs('f1', 'Foot of Kai', 'takedafoot', 130, 60, 96, 32, advance(at(6))), theirs('f2', 'Foot of Shinano', 'takedafoot', 130, 10, 96, 32, advance(at(18))), theirs('f3', 'Foot of Kōzuke', 'takedafoot', 130, -50, 96, 32, advance(at(24))), theirs('kat', 'Takeda Katsuyori\'s guard', 'takeda', 70, 0, 130, 18, { leader: { name: 'Takeda Katsuyori', look: 'takeda' } }, charge(at(90))), theirs('gun', 'Takeda gunners', 'teppo', 50, 0, 60, 25, advance(at(2), [0, 40])),
      ],
      play: {
        who: 'Takeda Katsuyori', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Break through the fence and rout them.',
        brief: 'Your father never lost a battle like this. His old generals are begging you to go home, and drank a farewell cup of water together this morning. The enemy has three times your numbers but is hiding behind a fence. It rained last night. Perhaps the powder is wet.',
        tip: 'A gun fires once and then it is a stick. Let the infantry take the volley, and go for the ends of the fence.',
        zone: [[-150, 40, 150, 170]],
        start: { c1: plan(hold()), c2: plan(hold()), c3: plan(hold()), c4: plan(hold()), f1: plan(hold()), f2: plan(hold()), f3: plan(hold()), kat: plan(hold()), gun: plan(hold()) },
        best: { c1: plan(charge(at(40), [136, -20], [110, -60]), 130, 60, 12), c2: plan(charge(at(44)), 90, 70, 14), c3: plan(charge(at(40), [-136, -20], [-110, -60]), -130, 60, 12), c4: plan(charge(at(44)), -90, 70, 14), f1: plan(advance(start), 86, 50, 26), f2: plan(advance(start), 0, 50, 40), f3: plan(advance(start), -84, 50, 26), kat: plan(charge(at(70)), 40, 100, 18), gun: plan(advance(start, [0, 34]), 0, 44, 25) },
      },
    },
  ],
  numbers: 'About 38,000 under Oda and Tokugawa, 15,000 Takeda. Perhaps 10,000 Takeda fell, including most of the famous old generals.',
  after: 'The Takeda charged again and again until early afternoon. The horses slowed at the stream, the guns fired in turns through the fence, and spearmen dealt with whoever got there. Eight of the clan\'s twenty-four great generals died. Seven years later the Takeda were gone, and so was Nobunaga, betrayed by one of his own in a burning temple.',
};

export const sekigahara: Battle = {
  id: 'sekigahara', name: 'Sekigahara', date: '21 October 1600', day: [10, 21], year: 1600, place: 'Sekigahara, Japan', era: 'Sengoku Period', men: 75,
  field: {
    size: 480, geo: [35.369, 136.463, 280, 6], relief: 0.4, biome: 'japanfall', earthy: true, sky: 'mist', hours: [8, 10.5], skies: [{ h: 8, sky: 'mist', haze: 7 }, { h: 9.4, sky: 'mist', haze: 2.6 }, { h: 10.4, sky: 'mist', haze: 1.4 }], wind: 0.3, forest: 0.7, forestKind: ['pine', 'maple', 'autumn'], bushes: 3, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 0], r: 240, k: 0.8 }, { t: 'hill', at: [150, 70], r: 74, h: 17, flat: 0.35 }, { t: 'hill', at: [-120, 130], r: 80, h: 15, flat: 0.3 }, { t: 'hill', at: [0, -206], r: 80, h: 10, flat: 0.4 }],
    paint: [
      { t: 'road', pts: [[10, -240], [0, -90], [14, 30], [-6, 240]], w: 6 }, { t: 'road', pts: [[-240, 0], [-100, 10], [10, 20]], w: 5 }, { t: 'river', pts: [[90, -240], [82, -110], [96, 0], [74, 110], [86, 240]], w: 5, shallow: true }, { t: 'crop', poly: [[-90, -60], [-14, -64], [-10, 6], [-94, 10]], crop: 'stubble' }, { t: 'crop', poly: [[14, -60], [70, -58], [76, 10], [20, 14]], crop: 'reeds' },
      { t: 'wood', poly: [[180, 0], [236, 0], [236, 160], [170, 150]], n: 36, kind: 'maple' }, { t: 'wood', poly: [[-190, 120], [-236, 110], [-236, 236], [-120, 236], [-140, 190]], n: 36, kind: 'pine' }, { t: 'stakes', pts: [[-150, 96], [-100, 88], [-60, 92]], style: 'palisade', gaps: [[-104, 88, 6]] },
      { t: 'house', at: [-34, 30], w: 6, l: 9, h: 2.6, rot: 8, style: 'japan' }, { t: 'house', at: [-20, 50], w: 6, l: 8, h: 2.6, rot: -12, style: 'japan' }, { t: 'house', at: [28, 44], w: 6, l: 8, h: 2.6, rot: 80, style: 'japan' },
    ],
  },
  sides: [
    {
      name: 'Eastern Army', short: 'East', color: '#3a5a96', flag: 'tokugawa', banners: { fuk: 'fukushima', kur: 'kuroda', tod: 'todo', ii: 'ii', hos: 'hosokawa' }, music: 'japan',
      units: [
        mine('iey', 'Tokugawa Ieyasu', 'samurai', 110, 0, -150, 28, { leader: { name: 'Tokugawa Ieyasu', look: 'general' }, note: 'He has been writing letters all summer.' }), mine('fuk', 'Fukushima Masanori', 'ashigaru', 150, 36, -66, 30), mine('ii', 'Ii Naomasa, the Red Devils', 'samuraired', 100, 0, -66, 25), mine('hos', 'Hosokawa Tadaoki', 'samurai', 100, -40, -66, 25), mine('kur', 'Kuroda Nagamasa', 'ashigaru', 130, -80, -66, 26), mine('tod', 'Tōdō Takatora', 'ashigaru', 120, 76, -70, 24),
        mine('tep', 'Gunners', 'teppo', 110, 0, -40, 55), mine('cav', 'Mounted samurai', 'samcav', 70, 110, -76, 18),
      ],
      play: {
        who: 'Tokugawa Ieyasu', goal: { kind: 'rout', share: 0.7 }, time: 260,
        task: 'Break the Western Army.',
        brief: 'You have marched into a valley with the enemy on three sides of it. On paper you have already lost. But you own a few of the names on that paper. Kobayakawa Hideaki sits on the hill to your left with a huge force and has not moved. He promised to be yours. He promised them the same.',
        tip: 'Kobayakawa is waiting to be sure of you. Send someone up to the foot of his hill, or put some shots into it.',
        zone: [[-160, -190, 160, -20]],
        start: { iey: plan(hold()), fuk: plan(hold()), ii: plan(hold()), hos: plan(hold()), kur: plan(hold()), tod: plan(hold()), tep: plan(hold()), cav: plan(hold()) },
        best: { iey: plan(advance(at(70)), 0, -110, 28), fuk: plan(advance(), 44, -50, 30), ii: plan(charge(at(20)), 4, -50, 25), hos: plan(advance(), -40, -50, 25), kur: plan(advance(), -84, -50, 26), tod: plan(advance(start, [92, 26]), 92, -46, 24), tep: plan(advance(), 10, -30, 55), cav: plan(charge(start, [104, 20]), 124, -46, 12) },
      },
    },
    {
      name: 'Western Army', short: 'West', color: '#a85a2c', flag: 'ishida', banners: { kob: 'kobayakawa', uk1: 'ukita', uk2: 'akashi', kon: 'konishi', mor: 'mori', ota: 'otani', shi: 'shimazu' }, music: 'japan',
      units: [
        theirs('ish', 'Ishida Mitsunari', 'samurai', 110, -100, 104, 28, { leader: { name: 'Ishida Mitsunari', look: 'general' }, note: 'A brilliant administrator. Nobody likes him.' }, hold(start), advance(near(40))), theirs('shi', 'Shimazu Yoshihiro', 'samurai', 80, -56, 96, 20, { note: 'The messenger did not get off his horse, so he is not taking part.' }, hold(start), charge(near(24))), theirs('kon', 'Konishi Yukinaga', 'ashigaru', 130, -20, 78, 26, advance(at(24))), theirs('uk1', 'Ukita Hideie', 'ashigaru', 150, 14, 80, 30, advance(at(14))), theirs('uk2', 'Akashi Takenori', 'ashigaru', 120, 46, 84, 24, advance(at(20))),
        theirs('ota', 'Ōtani Yoshitsugu', 'ashigaru', 90, 78, 60, 18, { note: 'Blind with leprosy, commanding from a chair. He has never trusted Kobayakawa.' }, hold(start), advance(near(40))), theirs('tew', 'Gunners', 'teppo', 100, -10, 56, 50),
        theirs('kob', 'Kobayakawa Hideaki', 'ashigaru', 190, 146, 62, 38, { face: 230, fixed: true, leader: { name: 'Kobayakawa Hideaki', look: 'general' }, note: 'Nineteen years old. Everyone is waiting for him.' }, { ...charge(near(66), [90, 60]), side: 0 }, { ...charge(at(150), [90, 60]), side: 0 }),
        theirs('mor', 'Mōri Hidemoto', 'samurai', 100, 60, 200, 25, { fixed: true, note: 'His own vanguard is blocking the road. He says he is having lunch.' }, hold(start)),
      ],
      play: {
        who: 'Ishida Mitsunari', goal: { kind: 'rout', share: 0.7 }, time: 260,
        task: 'Break the Eastern Army.',
        brief: 'You chose the ground and it is perfect: hills on both sides and Ieyasu in the bottom of the bowl. If everybody does what they swore, he is finished by noon. Kobayakawa, on the hill to your right as you face him, commands more men than anyone. He has been avoiding your eyes. Mōri behind you is busy eating.',
        tip: 'Plan for the day you actually have. Someone should be standing ready at the foot of Kobayakawa\'s hill.',
        zone: [[-160, 30, 110, 180]],
        start: { ish: plan(hold()), shi: plan(hold()), kon: plan(hold()), uk1: plan(hold()), uk2: plan(hold()), ota: plan(hold()), tew: plan(hold()) },
        best: { ish: plan(charge(at(30)), -60, 60, 28), shi: plan(charge(at(30)), -30, 80, 20), kon: plan(advance(at(6)), -24, 54, 26), uk1: plan(advance(at(6)), 10, 54, 30), uk2: plan(hold(), 84, 84, 24), ota: plan(hold(), 86, 60, 18), tew: plan(advance(), -10, 40, 50) },
      },
    },
  ],
  numbers: 'Around 75,000 on one side and 80,000 on the other, before people changed sides. Perhaps 30,000 died.',
  after: 'The fog lifted at eight and the lines fought evenly until noon. Ieyasu lost patience and fired on Kobayakawa\'s hill. The young man flinched, chose, and came down on Ōtani\'s flank, and four more lords switched after him. It was over by two. Ieyasu became shogun, and his family ruled a peaceful, closed Japan for 268 years.',
};

export const panipat: Battle = {
  id: 'panipat', name: 'Panipat', date: '21 April 1526', day: [4, 21], year: 1526, place: 'Panipat, north of Delhi', era: 'Founding of the Mughal Empire', men: 18,
  field: {
    size: 460, geo: [29.39, 76.97, 170, 7], relief: 0.2, biome: 'india', sky: 'hot', hours: [9, 11], wind: 0.6, weather: 'dust', forest: 0.12, forestKind: ['acacia', 'mango'], bushes: 4, rocks: 0.4,
    edits: [{ t: 'level', at: [0, 0], r: 250, k: 0.9 }],
    paint: [
      { t: 'wagons', pts: [[-96, -34], [-30, -32], [40, -34], [100, -36]], style: 'carts', gaps: [[-60, -33, 8], [0, -33, 8], [64, -35, 8]] }, { t: 'road', pts: [[6, -230], [0, -60], [-6, 60], [8, 230]], w: 5 }, { t: 'house', at: [-136, -60], w: 7, l: 6, h: 3.2, rot: 4, style: 'mud' }, { t: 'house', at: [-150, -44], w: 7, l: 7, h: 3, rot: 20, style: 'mud' }, { t: 'house', at: [-140, -80], w: 6, l: 8, h: 3, rot: -8, style: 'mud' }, { t: 'house', at: [-156, -96], w: 8, l: 7, h: 3.4, rot: 70, style: 'mud' }, { t: 'house', at: [-172, -66], w: 7, l: 7, h: 3, rot: 12, style: 'tomb' },
      { t: 'crop', poly: [[-80, 0], [70, -4], [80, 54], [-90, 60]], crop: 'stubble' }, { t: 'trees', at: [[136, -30], [142, -70], [150, 30], [-180, 80], [170, 120]], kind: 'acacia' }, { t: 'rough', poly: [[112, -110], [150, -114], [152, 10], [116, 14]] },
      { t: 'prop', at: [0, -150], kind: 'otag', rot: 0 }, { t: 'prop', at: [-24, -158], kind: 'tentround' }, { t: 'prop', at: [26, -160], kind: 'tentround' },
    ],
  },
  sides: [
    {
      name: 'Babur', short: 'Babur', color: '#2f7a52', flag: 'mughal', music: 'saracen',
      units: [
        mine('bab', 'Babur\'s household', 'mughalcav', 90, 0, -86, 23, { leader: { name: 'Babur', look: 'babur' }, note: 'Poet, gardener, descended from both Timur and Genghis.' }), mine('g1', 'Ustad Ali\'s matchlocks', 'mughalgun', 90, 34, -42, 30), mine('g2', 'Mustafa\'s matchlocks', 'mughalgun', 90, -34, -42, 30), mine('can', 'Ottoman cannon', 'bombard', 16, 0, -40, 4, { note: 'India has not seen these before.' }),
        mine('c1', 'Right wing', 'mughalcav', 90, -80, -66, 23), mine('c2', 'Left wing', 'mughalcav', 90, 84, -66, 23), mine('t1', 'Riders of Wali Qizil', 'mughalbow', 90, -100, -96, 18), mine('t2', 'Riders of Qara Quzi', 'mughalbow', 90, 110, -96, 18),
      ],
      play: {
        who: 'Babur of Kabul', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Break the army of Delhi.',
        brief: 'You have twelve thousand men and nowhere to run to. The Sultan of Delhi has perhaps a hundred thousand and a wall of elephants. You have spent a week tying seven hundred carts together with ropes of hide and leaving gaps for the guns. He is annoyed enough to come.',
        tip: 'Once they are bunched up in front of the carts, send the flying columns around both ends to shoot into their backs.',
        zone: [[-126, -150, 126, 0]],
        start: { bab: plan(hold()), g1: plan(hold(), 34, -4, 30), g2: plan(hold(), -34, -4, 30), can: plan(hold(), 0, -4, 4), c1: plan(hold(), -80, -10), c2: plan(hold(), 84, -10), t1: plan(hold()), t2: plan(hold()) },
        best: { bab: plan(charge(at(100)), 0, -84, 23), g1: plan(hold(), 30, -39, 36), g2: plan(hold(), -30, -38, 36), can: plan(hold(), 0, -38, 4), c1: plan(hold(), -78, -50, 23), c2: plan(hold(), 82, -52, 23), t1: plan(skirmish(at(20), [-150, 40], [-110, 110]), -108, -80, 12), t2: plan(skirmish(at(20), [160, 40], [120, 110]), 114, -80, 12) },
      },
    },
    {
      name: 'Sultanate of Delhi', short: 'Delhi', color: '#8c3a5c', flag: 'lodi', music: 'india',
      units: [
        theirs('el1', 'First elephants', 'elephantlodi', 4, 0, 54, 4, charge(at(10))), theirs('el2', 'Second elephants', 'elephantlodi', 4, 46, 54, 4, charge(at(12))), theirs('el3', 'Third elephants', 'elephantlodi', 4, -46, 54, 4, charge(at(12))), theirs('ibr', 'Sultan Ibrahim Lodi', 'lodicav', 100, 0, 124, 25, { leader: { name: 'Ibrahim Lodi', look: 'lodicav' }, note: 'He is mean with money and his nobles hate him.' }, charge(at(60))), theirs('c1', 'Lohani Afghans', 'lodicav', 110, 96, 72, 28, charge(at(8))), theirs('c2', 'Farmuli Afghans', 'lodicav', 110, -96, 72, 28, charge(at(8))),
        theirs('f1', 'Foot of Delhi', 'lodifoot', 170, 0, 78, 34, advance(at(8))), theirs('f2', 'Foot of Agra', 'lodifoot', 170, 44, 80, 34, advance(at(10))), theirs('f3', 'Foot of Gwalior', 'lodifoot', 170, -44, 80, 34, advance(at(10))), theirs('f4', 'Foot of Mewat', 'lodifoot', 170, 0, 100, 42, advance(at(16))),
      ],
      play: {
        who: 'Sultan Ibrahim Lodi', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Throw Babur back over the mountains.',
        brief: 'A small army from Kabul has shut itself in between a town and a ditch and is hiding behind carts. You have waited a week and your soldiers are eating the countryside bare. Your elephants have never faced gunpowder, and nobody has told you what it sounds like.',
        tip: 'Do not push everyone at the carts. They only cover the middle.',
        zone: [[-150, 24, 150, 170]],
        start: { el1: plan(hold()), el2: plan(hold()), el3: plan(hold()), ibr: plan(hold()), c1: plan(hold()), c2: plan(hold()), f1: plan(hold()), f2: plan(hold()), f3: plan(hold()), f4: plan(hold()) },
        best: { el1: plan(charge(at(40)), 88, 60, 4), el2: plan(charge(at(40)), 110, 60, 4), el3: plan(charge(at(40)), -88, 60, 4), ibr: plan(charge(at(80)), 0, 130, 25), c1: plan(charge(at(30)), 116, 44, 28), c2: plan(charge(at(30)), -116, 44, 28), f1: plan(advance(), 0, 40, 60), f2: plan(advance(), 64, 44, 34), f3: plan(advance(), -64, 44, 34), f4: plan(advance(at(20)), 90, 80, 34) },
      },
    },
  ],
  numbers: 'Babur says he had 12,000 men and Ibrahim 100,000 with nearly a thousand elephants. Modern guesses halve that. Around 15,000 of the sultan\'s men died.',
  after: 'The attack jammed itself between the town and the ditch. The guns frightened the elephants back through their own infantry, and the flying columns shot arrows into the mass from behind until noon. Ibrahim was the only sultan of Delhi to die in battle. Babur disliked India, missed his melons, and founded an empire that lasted three hundred years.',
};

export const otumba: Battle = {
  id: 'otumba', name: 'Otumba', date: '7 July 1520', day: [7, 7], year: 1520, place: 'Otumba, Mexico', era: 'Conquest of Mexico', men: 8,
  field: {
    size: 420, geo: [19.68, -98.76, 80, 4], relief: 0.3, biome: 'mexico', sky: 'summer', hours: [8.5, 10.5], wind: 0.5, forest: 0.1, forestKind: ['acacia', 'pine'], bushes: 7, rocks: 2,
    edits: [{ t: 'level', at: [0, 0], r: 230, k: 0.8 }, { t: 'hill', at: [0, 136], r: 64, h: 7, flat: 0.4 }],
    paint: [
      { t: 'crop', poly: [[-120, -60], [-30, -64], [-26, 30], [-126, 34]], crop: 'reeds' }, { t: 'crop', poly: [[-10, 10], [110, 6], [120, 70], [-6, 76]], crop: 'bare' }, { t: 'road', pts: [[-16, -210], [-10, -80], [0, 40], [6, 210]], w: 4 }, { t: 'house', at: [130, -30], w: 6, l: 7, h: 2.6, rot: 10, style: 'mud' }, { t: 'house', at: [144, -14], w: 5, l: 6, h: 2.4, rot: -20, style: 'mud' }, { t: 'house', at: [150, 150], w: 16, l: 16, h: 9, rot: 6, style: 'teocalli' }, { t: 'rough', poly: [[60, -90], [130, -96], [128, -44], [64, -40]] },
    ],
  },
  sides: [
    {
      name: 'Spain and Tlaxcala', short: 'Cortés', color: '#a8322c', flag: 'spain', banners: { cor: 'cortes', tl1: 'tlaxcala', tl2: 'tlaxcala', tl3: 'tlaxcala' }, music: 'medieval',
      units: [
        mine('cor', 'Cortés and the last horses', 'conqcav', 24, 0, -50, 8, { leader: { name: 'Hernán Cortés', look: 'cortes' }, note: 'There were a hundred horses a month ago.' }), mine('sp1', 'Spanish swordsmen', 'conquistador', 60, 0, -76, 20), mine('sp2', 'Narváez\'s men', 'conquistador', 50, 0, -104, 17), mine('tl1', 'Tlaxcalans of Tizatlan', 'tlaxcalan', 90, 30, -80, 18, { note: 'They have hated the Mexica for a hundred years.' }), mine('tl2', 'Tlaxcalans of Ocotelulco', 'tlaxcalan', 90, -30, -80, 18), mine('tl3', 'Tlaxcalans of Tepeticpac', 'tlaxcalan', 80, 0, -128, 20),
      ],
      play: {
        who: 'Hernán Cortés', goal: { kind: 'kill', unit: 'cih' }, time: 190,
        task: 'Kill the commander with the great feathered standard.',
        brief: 'A week ago you were thrown out of Mexico City with the loss of half your men and all your guns. Now the plain in front is white with cotton armour from one side to the other. You are wounded, everyone is wounded. On a rise in the distance stands a man with a net of gold on his back. Every order comes from him.',
        tip: 'You cannot beat them all. The horses are the only thing here they still fear.',
        zone: [[-110, -170, 110, -30]],
        start: { cor: plan(hold()), sp1: plan(hold()), sp2: plan(hold()), tl1: plan(hold()), tl2: plan(hold()), tl3: plan(hold()) },
        best: { cor: plan(charge(at(40), [96, 60], [30, 120]), 84, -60, 8), sp1: plan(shaped(advance(), 'square'), 0, -60, 16), sp2: plan(advance(), 0, -84, 17), tl1: plan(advance(), 28, -64, 18), tl2: plan(advance(), -28, -64, 18), tl3: plan(advance(at(20)), 0, -110, 20) },
      },
    },
    {
      name: 'The Mexica', short: 'Mexica', color: '#2f7a6a', flag: 'mexica', music: 'mexica',
      units: [
        theirs('cih', 'The Cihuacoatl', 'eagle', 60, 0, 128, 15, { leader: { name: 'Matlatzincatzin', look: 'cihuacoatl' }, note: 'War leader of the empire. The standard on his back means: follow me.' }), theirs('eag', 'Eagle warriors', 'eagle', 90, 24, 66, 23, charge(at(10))), theirs('jag', 'Jaguar warriors', 'jaguar', 90, -24, 66, 23, charge(at(10))),
        ...[[-90, 60], [-50, 78], [0, 84], [50, 78], [90, 60]].map(([x, z], i) => theirs('w' + (i + 1), ['Warriors of Otumba', 'Warriors of Teotihuacan', 'Warriors of Texcoco', 'Warriors of Calpulalpan', 'Warriors of Tepeapulco'][i], 'aztec', 190, x, z, 38, advance(at(4 + i * 3)))), theirs('w6', 'Young warriors', 'aztec', 170, 0, 106, 42, advance(at(30))),
      ],
      play: {
        who: 'The Cihuacoatl of Tenochtitlan', goal: { kind: 'rout', share: 0.85 }, rules: [{ kind: 'keep', unit: 'cih' }], time: 200,
        task: 'Let none of them get home.',
        brief: 'They murdered dancers at a festival and your king is dead. You drove them into the lake at night, loaded with your gold. A few hundred are left with their Tlaxcalan friends. In open country their big deer are faster than any man alive, and they know what your standard means.',
        tip: 'Stay out of reach of the horses. Surround everyone and let nothing out.',
        zone: [[-150, 24, 150, 160]],
        start: { cih: plan(hold(), 0, 60, 15), eag: plan(hold()), jag: plan(hold()), w1: plan(hold()), w2: plan(hold()), w3: plan(hold()), w4: plan(hold()), w5: plan(hold()), w6: plan(hold()) },
        best: { cih: plan(hold(), 0, 150, 15), eag: plan(charge(at(20)), 20, 60, 23), jag: plan(charge(at(20)), -20, 60, 23), w1: plan(advance(start, [-90, -60], [-40, -110]), -110, 44, 38), w2: plan(advance(), -56, 40, 38), w3: plan(hold(), 0, 126, 50), w4: plan(advance(), 56, 40, 38), w5: plan(advance(start, [90, -60], [40, -110]), 110, 44, 38), w6: plan(advance(at(10)), 0, 70, 42) },
      },
    },
  ],
  numbers: 'About 500 Spaniards and perhaps 2,000 to 3,000 Tlaxcalans. Cortés said 200,000 against them. Twenty thousand is a more likely figure.',
  after: 'They fought in a ring for four hours. Then Cortés saw the standard, called five riders and charged straight at it. Juan de Salamanca killed the commander with a lance and handed Cortés the feathers. The army around them simply stopped. A year later smallpox and siege had finished what was left of Tenochtitlan, and Mexico City was built on top of it.',
};
