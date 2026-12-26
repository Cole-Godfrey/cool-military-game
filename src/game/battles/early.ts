import type { Battle } from '../battle.ts';
import { advance, at, charge, hold, houses, mine, near, once, plan, props, shaped, skirmish, start, theirs } from './kit.ts';

export const breitenfeld: Battle = {
  id: 'breitenfeld', name: 'Breitenfeld', date: '17 September 1631', day: [9, 17], year: 1631, place: 'North of Leipzig, Saxony', era: 'Thirty Years\' War', men: 35,
  field: {
    size: 480, geo: [51.405, 12.36, 190, 6], relief: 0.3, biome: 'meadow', sky: 'gusty', hours: [14, 17.6], skies: [{ h: 14, sky: 'gusty' }, { h: 16.3, sky: 'gusty' }, { h: 17.5, sky: 'gold' }], wind: 0.8, weather: 'dust', forest: 0.15, forestKind: ['oak', 'poplar'], bushes: 2, rocks: 0.2,
    edits: [{ t: 'level', at: [0, 0], r: 250, k: 0.85 }, { t: 'ridge', pts: [[-200, 96], [0, 90], [200, 100]], w: 60, h: 4 }],
    paint: [
      { t: 'crop', poly: [[-220, -30], [-70, -34], [-66, 50], [-226, 54]], crop: 'plough' }, { t: 'crop', poly: [[-54, -30], [60, -34], [64, 46], [-50, 50]], crop: 'stubble' }, { t: 'crop', poly: [[76, -34], [226, -30], [230, 56], [80, 48]], crop: 'bare' }, { t: 'crop', poly: [[-200, -170], [-60, -176], [-56, -96], [-204, -90]], crop: 'stubble' }, { t: 'crop', poly: [[60, 110], [210, 116], [206, 190], [66, 186]], crop: 'plough' },
      { t: 'road', pts: [[24, -240], [10, -90], [-6, 40], [-30, 240]], w: 5 }, { t: 'river', pts: [[-240, -200], [-90, -206], [40, -196], [240, -210]], w: 5, d: 0.8, shallow: true }, ...houses('frame', [-54, 186, 10], [-70, 200, -20], [-36, 206, 40], [-84, 182, 80]), { t: 'house', at: [-58, 218], w: 7, l: 14, h: 5, rot: 6, style: 'church' }, ...houses('frame', [60, -220, 12], [80, -214, -30]), { t: 'trees', at: [[-90, 200], [-30, 222], [96, -222], [44, -226]], kind: 'poplar' },
    ],
  },
  sides: [
    {
      name: 'Sweden and Saxony', short: 'Swedes', color: '#2f62a8', flag: 'sweden', banners: { sax: 'saxony', yel: 'sweden:#e0b23c:#2a5490', blu: 'sweden:#3b67a8', sco: 'sweden:#3f7a4a', pik: 'sweden:#e0b23c:#2a5490' }, music: 'trumpets',
      units: [
        mine('king', 'Gustavus and the Finnish horse', 'harquebusier', 90, -120, -64, 23, { leader: { name: 'Gustavus Adolphus', look: 'gustavus', horse: 'h_officer' }, note: 'He is short-sighted and leads from the front anyway.' }), mine('ban', 'Banér\'s horse', 'harquebusier', 80, -85, -64, 20), mine('mus', 'Musketeers between the horses', 'swede', 60, -102, -52, 20),
        mine('yel', 'Yellow Brigade', 'swede', 120, -32, -64, 40), mine('blu', 'Blue Brigade', 'swede', 120, 16, -64, 40), mine('pik', 'Pikes of both brigades', 'swedepike', 120, -8, -78, 24), mine('sco', 'Scots Brigade', 'swede', 90, -8, -112, 30), mine('hor', 'Horn\'s horse', 'harquebusier', 90, 62, -64, 23, { note: 'On the left, next to the Saxons.' }), mine('gun', 'Torstensson\'s guns', 'regpiece', 25, -8, -48, 5),
        mine('sax', 'Saxon army', 'musketeer', 170, 128, -60, 43, { fixed: true, note: 'New uniforms, never been in a battle. Their Elector is somewhere behind them.' }),
      ],
      play: {
        who: 'Gustavus Adolphus of Sweden', goal: { kind: 'rout', share: 0.7 }, time: 250,
        task: 'Break the Imperial army.',
        brief: 'Tilly has never lost a battle. His men fight in huge blocks of pikes, thirty deep, the way everyone has for a century. Yours stand in thin lines with light guns that three men can drag, and can turn to face anywhere. Your Saxon allies on the left look splendid, and you do not expect them to stay.',
        tip: 'When the Saxons run, your whole left side will be open. Decide now who closes it.',
        zone: [[-180, -190, 92, -34]],
        start: { king: plan(hold()), ban: plan(hold()), mus: plan(hold()), yel: plan(hold()), blu: plan(hold()), pik: plan(hold()), sco: plan(hold()), hor: plan(hold()), gun: plan(hold()) },
        best: { king: plan(charge(once('pap', 'breaks'), [-90, 60], [0, 70]), -124, -60, 23), ban: plan(charge(near(40)), -88, -60, 20), mus: plan(hold(), -104, -50, 20), yel: plan(advance(at(70)), -30, -56, 40), blu: plan(advance(at(70)), 14, -56, 40), pik: plan(advance(at(74)), -8, -68, 24), sco: plan(advance(once('sax', 'breaks'), [70, -70]), 60, -110, 30, 60), hor: plan(charge(near(44)), 60, -70, 23), gun: plan(hold(), -8, -44, 6) },
      },
    },
    {
      name: 'The Holy Roman Empire', short: 'Imperials', color: '#b08a2c', flag: 'empire', music: 'trumpets',
      units: [
        theirs('t1', 'Tercio of Holstein', 'tercio', 140, -40, 84, 14, { leader: { name: 'Count Tilly', look: 'officer30' }, note: 'Seventy-two years old, and dressed for the previous century.' }, advance(at(36))), theirs('t2', 'Tercio of Savelli', 'tercio', 140, 6, 84, 14, advance(at(26), [60, -10])), theirs('t3', 'Tercio of Baldiron', 'tercio', 140, 52, 84, 14, advance(at(20), [90, -10])),
        theirs('m1', 'Imperial musketeers', 'imperial30', 110, -18, 80, 28, advance(at(34))), theirs('m2', 'Musketeers of the League', 'imperial30', 110, 30, 80, 28, advance(at(24), [60, 0])), theirs('pap', 'Pappenheim\'s cuirassiers', 'cuirass30', 110, -120, 74, 28, { leader: { name: 'Pappenheim', look: 'cuirass30', horse: 'h_officer' }, note: 'He is supposed to be waiting for orders.' }, charge(at(3))), theirs('fur', 'Fürstenberg\'s cuirassiers', 'cuirass30', 110, 112, 74, 28, charge(at(10))), theirs('cro', 'Isolani\'s Croats', 'tatar', 70, 160, 74, 18, charge(at(10))),
        theirs('egun', 'Imperial guns', 'heavy17', 24, 4, 62, 4),
      ],
      play: {
        who: 'Johann Tserclaes, Count of Tilly', goal: { kind: 'rout', share: 0.7 }, time: 250,
        task: 'Break the Swedes and Saxons.',
        brief: 'You have won for eleven years with the same blocks of pikes, and you have the wind behind you. The Saxons opposite your right are recruits in clean coats. The Swedes beside them are something else: thin lines, small guns, and horsemen who charge instead of trotting up to fire pistols.',
        tip: 'The Saxons will run if you push. What wins the day is turning into the Swedes before they turn to meet you.',
        zone: [[-190, 40, 190, 190]],
        start: { t1: plan(hold()), t2: plan(hold()), t3: plan(hold()), m1: plan(hold()), m2: plan(hold()), pap: plan(hold()), fur: plan(hold()), cro: plan(hold()), egun: plan(hold()) },
        best: { t1: plan(advance(at(44)), -20, 70, 14), t2: plan(advance(start, [80, -20]), 50, 60, 14), t3: plan(advance(start, [110, -20]), 90, 60, 14), m1: plan(advance(at(30)), 10, 66, 28), m2: plan(advance(start, [70, -10]), 70, 56, 28), pap: plan(charge(at(50)), -110, 80, 28), fur: plan(charge(), 130, 56, 28), cro: plan(charge(start, [170, -90], [60, -110]), 172, 60, 18), egun: plan(hold(), 0, 52, 6) },
      },
    },
  ],
  numbers: '23,000 Swedes and 18,000 Saxons against 35,000. Tilly lost some 7,000 dead and most of the rest as prisoners. The Swedes lost about 2,100.',
  after: 'The Saxons ran within half an hour and robbed the Swedish baggage on the way. Tilly swung his blocks round to roll up the open flank, and found Horn already facing him. Gustavus rode through the Imperial left, captured the guns and turned them on their owners. For a century afterwards every army in Europe was drilled to fight in lines.',
};

export const rocroi: Battle = {
  id: 'rocroi', name: 'Rocroi', date: '19 May 1643', day: [5, 19], year: 1643, place: 'Rocroi, Ardennes', era: 'Thirty Years\' War', men: 28,
  field: {
    size: 460, geo: [49.905, 4.51, 40, 5], relief: 0.3, biome: 'green', sky: 'sunrise', hours: [4.6, 7], skies: [{ h: 4.6, sky: 'sunrise', k: 1.4 }, { h: 5.4, sky: 'sunrise', k: 1.1 }, { h: 6.3, sky: 'sunrise' }], wind: 0.3, forest: 0.6, forestKind: ['oak', 'birch', 'beech'], bushes: 3, rocks: 0.2,
    edits: [{ t: 'level', at: [0, 0], r: 240, k: 0.85 }, { t: 'ridge', pts: [[-160, -66], [0, -60], [160, -70]], w: 50, h: 4 }, { t: 'ridge', pts: [[-160, 86], [0, 80], [160, 90]], w: 50, h: 4 }],
    paint: [
      { t: 'marsh', poly: [[110, -40], [200, -50], [210, 60], [130, 50]] }, { t: 'wood', poly: [[-140, -90], [-220, -110], [-220, 110], [-160, 100], [-130, 40], [-126, -20]], n: 36, kind: 'oak' }, { t: 'wood', poly: [[150, -220], [220, -220], [220, -90], [170, -100]], n: 34, kind: 'birch' }, { t: 'road', pts: [[-40, -230], [-20, -80], [10, 40], [0, 230]], w: 5 }, { t: 'crop', poly: [[-90, 116], [40, 110], [44, 170], [-96, 176]], crop: 'wheat' },
      { t: 'wall', pts: [[80, 214], [20, 210], [-50, 214]] }, ...houses('stone', [20, 224, 6, 6, 9, 5], [-14, 226, -8, 6, 9, 5], [48, 226, 14, 6, 8, 5]), { t: 'house', at: [-34, 226], w: 8, l: 14, h: 5, rot: 0, style: 'church' },
    ],
  },
  sides: [
    {
      name: 'France', short: 'French', color: '#2f55a8', flag: 'france', banners: { m1: 'whitecross:#a9252a', p1: 'whitecross:#a9252a', m2: 'swiss', p2: 'whitecross:#1f1c1d' }, music: 'trumpets',
      units: [
        mine('eng', 'Enghien\'s horse', 'frhorse', 100, -88, -70, 25, { leader: { name: 'The Duke of Enghien', look: 'enghien', horse: 'h_officer' }, note: 'Twenty-one years old. He slept so well last night they had to wake him.' }), mine('gas', 'Gassion\'s horse', 'frhorse', 90, -60, -96, 23), mine('fer', 'La Ferté\'s horse', 'frhorse', 90, 88, -70, 23, { note: 'Yesterday he charged without orders. He would like another go.' }), mine('sir', 'Sirot\'s reserve', 'frhorse', 70, 0, -130, 18),
        mine('p1', 'Regiment of Picardy', 'pikeman', 110, -28, -66, 16), mine('p2', 'Regiment of Piedmont', 'pikeman', 110, 28, -66, 16), mine('m1', 'Musketeers of Picardy', 'musketeer', 120, -2, -64, 30), mine('m2', 'Swiss and Scots muskets', 'musketeer', 120, 0, -94, 40), mine('gun', 'French guns', 'frgun43', 20, 0, -48, 4),
      ],
      play: {
        who: 'Louis de Bourbon, Duke of Enghien', goal: { kind: 'rout', share: 0.7 }, time: 250,
        task: 'Break the Army of Flanders.',
        brief: 'The king died five days ago and the new one is four. The Spanish have the best infantry in the world and have parked it between you and a French fortress. Your advisers want to wait. Somebody deserted last night and told you there are a thousand musketeers hidden in the wood on your right.',
        tip: 'Win with the horse on one wing, then ride around behind their infantry. Attack the tercios from the front last of all.',
        zone: [[-120, -180, 140, -30]],
        start: { eng: plan(hold()), gas: plan(hold()), fer: plan(hold()), sir: plan(hold()), p1: plan(hold()), p2: plan(hold()), m1: plan(hold()), m2: plan(hold()), gun: plan(hold()) },
        best: { eng: plan(charge(at(8)), -84, -60, 25), gas: plan(charge(at(4), [-116, 20], [-90, 90]), -112, -64, 16), fer: plan(hold(), 84, -76, 23), sir: plan(charge(near(44)), 60, -110, 18), p1: plan(advance(at(90)), -28, -60, 16), p2: plan(advance(at(90)), 28, -60, 16), m1: plan(advance(at(80)), 0, -56, 36), m2: plan(advance(at(90)), 0, -76, 40), gun: plan(hold(), 0, -44, 5) },
      },
    },
    {
      name: 'Spain', short: 'Spanish', color: '#b0342b', flag: 'spain', banners: { t1: 'spain:#e0b23c', t3: 'spain:#6f93bd', ise: 'empire' }, music: 'trumpets',
      units: [
        theirs('t1', 'Tercio of Alburquerque', 'tercio', 150, -34, 76, 15, { note: 'They have not been beaten since anyone can remember.' }, hold(start), advance(once('alb', 'breaks'))), theirs('t2', 'Tercio of Velandia', 'tercio', 150, 0, 76, 15, { leader: { name: 'Count of Fontaine', look: 'officer30' }, note: 'He has gout, so he is commanding from a chair.' }, hold(start), advance(near(40))), theirs('t3', 'Tercio of Garciez', 'tercio', 150, 34, 76, 15, hold(start), advance(at(70))),
        theirs('em1', 'Walloon muskets', 'musketeer', 120, -16, 104, 30, advance(at(40))), theirs('em2', 'Italian muskets', 'musketeer', 120, 20, 104, 30, advance(at(30))), theirs('alb', 'Alburquerque\'s horse', 'cuirass30', 100, -90, 70, 25, charge(at(16))), theirs('ise', 'Isenburg\'s Alsatian horse', 'cuirass30', 110, 90, 70, 28, charge(at(10))), theirs('amb', 'Musketeers in the wood', 'musketeer', 70, -128, 0, 24, { hidden: true, face: 200, note: 'Hidden, they believe.' }), theirs('egun', 'Spanish guns', 'heavy17', 18, 0, 58, 3),
      ],
      play: {
        who: 'Francisco de Melo', goal: { kind: 'rout', share: 0.65 }, time: 250,
        task: 'Break the French army.',
        brief: 'Paris is open if this army goes away. Your tercios are the finest foot soldiers alive and you have put a thousand muskets in the wood on your left as a surprise. More men are due from Luxembourg tomorrow. The boy commanding the French does not look as though he will wait for them.',
        tip: 'Nothing breaks a tercio except being left alone. Keep horse near it on both sides.',
        zone: [[-110, 40, 130, 180], [-142, -16, -112, 20]],
        start: { t1: plan(hold(), -34, 130), t2: plan(hold(), 0, 130), t3: plan(hold(), 34, 130), em1: plan(hold()), em2: plan(hold()), alb: plan(hold()), ise: plan(hold()), egun: plan(hold()) },
        best: { t1: plan(advance(at(30)), -30, 70, 15), t2: plan(advance(at(30)), 0, 66, 15), t3: plan(advance(at(30)), 30, 70, 15), em1: plan(advance(at(20)), -14, 56, 40), em2: plan(advance(at(20)), 24, 56, 40), alb: plan(charge(near(50)), -86, 80, 25), ise: plan(charge(at(6), [110, -40], [40, -110]), 100, 60, 20), egun: plan(hold(), 0, 46, 5) },
      },
    },
  ],
  numbers: 'About 23,000 on each side. Spain lost roughly 5,000 dead and wounded and as many captured, most of them veterans it could not replace.',
  after: 'Each side won on its own right. Enghien, instead of chasing, led his horsemen all the way round behind the Spanish army and hit the other wing from the back. The tercios stood in a square and threw back three assaults before cannon broke it. Asked how many they had been, a Spanish captain answered: count the dead.',
};

export const naseby: Battle = {
  id: 'naseby', name: 'Naseby', date: '14 June 1645', day: [6, 14], year: 1645, place: 'Northamptonshire, England', era: 'English Civil War', men: 15,
  field: {
    size: 480, geo: [52.413, -0.99, 350, 4], relief: 0.3, biome: 'green', sky: 'gusty', hours: [9, 11], wind: 0.8, forest: 0.3, forestKind: ['oak', 'beech'], bushes: 3, rocks: 0,
    edits: [{ t: 'level', at: [0, 0], r: 250, k: 0.85 }, { t: 'ridge', pts: [[-250, -76], [-80, -68], [80, -66], [250, -78]], w: 58, h: 8 }, { t: 'ridge', pts: [[-250, 104], [-60, 96], [80, 98], [250, 108]], w: 56, h: 8 }],
    paint: [
      { t: 'hedge', pts: [[158, -96], [154, -40], [159, 20], [154, 84]] }, { t: 'hedge', pts: [[158, -96], [204, -100]] }, { t: 'hedge', pts: [[154, 84], [214, 90]] }, { t: 'rough', poly: [[-206, -20], [-112, -26], [-106, 36], [-198, 44]] }, { t: 'crop', poly: [[-204, -18], [-120, -24], [-112, 34], [-198, 40]], crop: 'scrub' }, { t: 'crop', poly: [[-90, -170], [-10, -176], [-6, -116], [-86, -110]], crop: 'wheat' }, { t: 'crop', poly: [[20, -178], [110, -172], [104, -118], [24, -114]], crop: 'plough' }, { t: 'crop', poly: [[-60, 140], [40, 136], [44, 196], [-56, 200]], crop: 'wheat' }, { t: 'marsh', poly: [[60, 2], [124, -2], [128, 26], [66, 30]] }, { t: 'river', pts: [[-250, 26], [-170, 12], [-104, 20], [-52, 6], [-10, 16], [44, 6], [92, 16], [150, 4], [250, 22]], w: 2.2, d: 0.5, shallow: true },
      { t: 'road', pts: [[-20, -240], [-14, -160], [4, -90], [-4, 20], [10, 120], [0, 240]], w: 4 }, ...houses('windmill', [58, -158, 20, 6, 6, 9]), ...houses('farm', [-128, -196, 10, 7, 12, 3.4], [-146, -186, 80, 6, 10, 3], [-120, -214, 40, 6, 11, 3.2]), ...houses('church', [-160, -210, 0, 9, 22, 7]), ...props('wagonopen', [140, -186, 30], [152, -178, 70], [164, -190, 10], [146, -198, 100], [176, -180, 40]), ...props('wagon', [158, -202, 80], [170, -206, 20]), { t: 'trees', at: [[-180, -170], [-104, -180], [190, -140], [200, 40], [176, 130], [-190, 90], [-176, 150]], kind: 'oak' },
    ],
  },
  sides: [
    {
      name: 'Parliament', short: 'Parliament', color: '#c2572b', flag: 'parliament', music: 'psalm',
      units: [
        mine('cr1', 'Cromwell\'s Ironsides', 'ironside', 100, -108, -42, 34, { leader: { name: 'Oliver Cromwell', look: 'ironside' }, note: 'He arrived yesterday. The whole army cheered.' }), mine('cr2', 'Rossiter and Fiennes', 'nmahorse', 80, -108, -74, 30), mine('cr3', 'Cromwell\'s reserve', 'nmahorse', 60, -108, -104, 26),
        mine('ir1', 'Ireton\'s horse', 'nmahorse', 100, 102, -42, 34, { leader: { name: 'Henry Ireton', look: 'ironside' }, note: 'He was made commander of this wing this morning.' }), mine('ir2', 'Ireton\'s second line', 'nmahorse', 70, 102, -76, 28),
        mine('mu1', 'Musketeers of Fairfax and Montagu', 'nmafoot', 100, -40, -42, 28), mine('pik', 'Pikemen of the front line', 'nmapike', 96, 2, -42, 16, { leader: { name: 'Philip Skippon', look: 'officer45' }, note: 'More than half of the foot are new men, taken off the street this spring.' }), mine('mu2', 'Musketeers of Waller and Skippon', 'nmafoot', 100, 44, -42, 28),
        mine('res', 'Rainsborough, Hammond and Pride', 'nmafoot', 110, 4, -84, 30, { note: 'The second line of foot.' }), mine('oke', 'Okey\'s dragoons', 'nmadrag', 46, 174, -10, 23, { face: 270, note: 'They have left their horses with every tenth man and lined the hedge.' }), mine('gun', 'Field guns', 'nmagun', 15, 2, -34, 3),
      ],
      play: {
        who: 'Sir Thomas Fairfax', goal: { kind: 'rout', share: 0.7 }, time: 230,
        task: 'Destroy the king\'s army.',
        brief: 'Parliament has thrown out its lords and built a new army on regular pay, with red coats and Bible readings. The king\'s officers call it the New Noddle. It has never fought a battle. Across the shallow valley stand the king, his nephew Rupert, who has not lost a charge in three years, and foot regiments that have been doing this since 1642. You have half as many men again as they do.',
        tip: 'Rupert will break the wing he hits, and then he will not be able to stop his men. The question is what your own other wing does after it has won.',
        zone: [[-200, -190, 150, -24], [160, -92, 210, 80]],
        start: { cr1: plan(hold(), -60, -100, 34), cr2: plan(hold(), 0, -120, 30), cr3: plan(hold(), 60, -120, 26), ir1: plan(hold(), 110, -60, 34), ir2: plan(hold(), 110, -90, 28), mu1: plan(hold(), -60, -50, 28), pik: plan(hold(), -20, -50, 16), mu2: plan(hold(), 20, -50, 28), res: plan(hold(), 60, -50, 30), oke: plan(hold()), gun: plan(hold(), -100, -50, 3) },
        best: { cr1: plan(charge(start, [-108, 20]), -108, -36, 34), cr2: plan(charge(at(26), [-90, 60], [-20, 80]), -108, -62, 30), cr3: plan(charge(at(40), [-80, 60], [0, 90]), -108, -88, 26), ir1: plan(hold(), 104, -46, 38), ir2: plan(charge(once('ir1', 'fights')), 104, -78, 28), mu1: plan(hold(), -42, -38, 30), pik: plan(hold(), 0, -38, 18), mu2: plan(hold(), 42, -38, 30), res: plan(advance(once('mu1', 'fights')), 4, -70, 34), oke: plan(hold(), 172, -10, 23, 270), gun: plan(hold(), 0, -30, 3) },
      },
    },
    {
      name: 'The king\'s army', short: 'Royalists', color: '#2f5da8', flag: 'royalist', music: 'cavalier',
      units: [
        theirs('ru1', 'Rupert\'s horse', 'cavalier', 100, 104, 62, 34, { leader: { name: 'Prince Rupert of the Rhine', look: 'cavalier', horse: 'h_officer' }, note: 'He is twenty-five and commands the whole army. He is about to lead the charge himself and command none of it.' }, charge(at(3))), theirs('ru2', 'Northampton\'s horse', 'cavalier', 56, 104, 94, 28, charge(at(12))),
        theirs('lan', 'Langdale\'s Northern Horse', 'northern', 100, -108, 60, 34, { note: 'They wanted to go home to Yorkshire and were brought here instead.' }, charge(at(16))),
        theirs('ast', 'Astley\'s foot', 'royalmusk', 90, 46, 54, 26, { leader: { name: 'Lord Astley', look: 'officer30' }, note: 'He is sixty-six. Before one battle he prayed: "If I forget thee, do not thou forget me. March on, boys."' }, charge(at(5))), theirs('bar', 'Bard\'s pikemen', 'pikeman', 72, 2, 54, 14, charge(at(5))), theirs('lis', 'Lisle\'s foot', 'royalmusk', 84, -42, 54, 26, charge(at(7))),
        theirs('blu', 'Rupert\'s Bluecoats', 'bluecoat', 56, 20, 92, 16, { note: 'They will not leave the field alive, and it will take three attacks to make sure of it.' }, advance(at(40), [10, 40])), theirs('kin', 'The King\'s Lifeguard', 'cavalier', 50, -24, 118, 20, { leader: { name: 'Charles I', look: 'gustavus', horse: 'h_officer' }, note: 'The last reserve.' }, charge(once('lan', 'breaks'))), theirs('egun', 'Royalist guns', 'roygun', 10, 24, 64, 2),
      ],
      play: {
        who: 'Charles I and Prince Rupert', goal: { kind: 'rout', share: 0.6 }, time: 240, rules: [{ kind: 'keep', unit: 'kin' }],
        task: 'Beat the New Model Army and keep the king alive.',
        brief: 'You have 9,000 men and they have at least 13,000. Your scouts could not find them this morning, so Rupert rode out himself and found all of them. You could still walk away to the north. But these are raw recruits, the wind is behind you, and your foot are the best soldiers left in England.',
        tip: 'Your foot can beat twice their number of recruits, but only if nobody rides into their side. Somebody has to keep Cromwell busy, and somebody has to stop Rupert\'s men from chasing all the way to the baggage.',
        zone: [[-170, 40, 144, 160]],
        start: { ru1: plan(charge()), ru2: plan(charge()), lan: plan(charge()), ast: plan(hold()), bar: plan(hold()), lis: plan(hold()), blu: plan(hold()), kin: plan(charge()), egun: plan(hold()) },
        best: { ru1: plan(charge(), 104, 48, 34), ru2: plan(charge(at(16), [90, -20], [50, -70]), 100, 76, 26), lan: plan(hold(), -100, 84, 40), ast: plan(charge(), 42, 46, 26), bar: plan(charge(at(1)), 2, 48, 14), lis: plan(charge(), -40, 46, 26), blu: plan(advance(at(14)), -66, 62, 14), kin: plan(hold(), -60, 110, 24), egun: plan(hold(), 24, 60, 2) },
      },
    },
  ],
  numbers: 'About 13,500 men for Parliament and 9,000 for the king. A thousand royalists were killed and 4,500 taken prisoner. Parliament lost around 400.',
  after: 'Rupert broke Ireton\'s wing and rode on for the baggage train a mile behind, where the guards refused to surrender. Cromwell beat the Northern Horse, stopped, and turned on the king\'s foot. Charles wanted to lead his lifeguard in. A Scottish earl grabbed his bridle, swore at him and turned the horse round, and the whole reserve took it for an order to leave. In the king\'s baggage they found his letters asking for Irish and French troops, and printed them. The war was over within a year.',
};

export const vienna: Battle = {
  id: 'vienna', name: 'Vienna', date: '12 September 1683', day: [9, 12], year: 1683, place: 'Kahlenberg, above Vienna', era: 'Great Turkish War', men: 70,
  field: {
    size: 500, geo: [48.262, 16.325, 135, 7], relief: 0.4, biome: 'meadow', earthy: true, sky: 'afternoon', hours: [16, 18.2], skies: [{ h: 16, sky: 'afternoon' }, { h: 16.9, sky: 'afternoon' }, { h: 18.1, sky: 'sunset', k: 0.9 }], wind: 0.6, forest: 0.5, forestKind: ['oak', 'beech', 'autumn'], bushes: 3, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 120], r: 190, k: 0.85 }, { t: 'tilt', dir: 180, from: -40, to: 250, h: 34 }],
    paint: [
      { t: 'crop', poly: [[-200, -40], [-60, -44], [-56, 26], [-206, 30]], crop: 'scrub' }, { t: 'crop', poly: [[60, -40], [150, -44], [156, 20], [64, 24]], crop: 'scrub' }, { t: 'wall', pts: [[-200, 34], [-120, 32], [-58, 30]] }, { t: 'wall', pts: [[62, 28], [110, 26], [156, 24]] }, { t: 'road', pts: [[30, -250], [10, -120], [-10, 20], [0, 250]], w: 6 }, { t: 'river', pts: [[210, -250], [196, -90], [206, 60], [200, 250]], w: 14, d: 2 },
      { t: 'wood', poly: [[-250, -250], [250, -250], [250, -180], [90, -172], [-60, -178], [-250, -168]], n: 34, kind: 'oak' }, ...houses('farm', [96, 40, 10], [116, 48, -20], [134, 38, 60], [152, 52, 12], [110, 62, 84]), { t: 'house', at: [128, 60], w: 7, l: 14, h: 5, rot: -10, style: 'church' },
      ...props('otag', [0, 160, 0]), ...props('tentround', [-30, 150], [30, 152], [-56, 166], [58, 170], [-20, 186], [24, 190], [-84, 158], [88, 160], [-60, 196], [62, 204], [-110, 180], [112, 186], [0, 206], [-140, 164], [140, 170]), ...props('tentb', [-44, 180], [44, 186], [-96, 200], [96, 206], [-124, 206], [128, 208]), ...props('campfire', [-14, 150], [40, 166], [-70, 178]),
      { t: 'wall', pts: [[230, 244], [80, 238], [-80, 238], [-230, 244]] }, { t: 'house', at: [30, 268], w: 12, l: 24, h: 9, rot: 90, style: 'church' }, ...houses('stone', [-20, 262, 4, 7, 10, 6], [-60, 266, -8, 7, 10, 6], [90, 264, 10, 7, 9, 6], [130, 268, -4, 7, 9, 6], [-110, 266, 6, 7, 10, 6]),
    ],
  },
  sides: [
    {
      name: 'The relief army', short: 'Allies', color: '#b0342b', flag: 'poland', banners: { imp: 'empire', sax: 'saxony', bav: 'bavaria', lor: 'lorraine' }, music: 'austria',
      units: [
        mine('sob', 'King Jan\'s winged hussars', 'hussar', 70, -40, -110, 18, { leader: { name: 'Jan Sobieski', look: 'sobieski' }, note: 'He is fifty-four and needs help getting on his horse.' }), mine('hu2', 'Winged hussars of Jabłonowski', 'hussar', 70, -84, -110, 18), mine('hu3', 'Winged hussars of Sieniawski', 'hussar', 60, -124, -110, 15), mine('pan', 'Pancerni', 'pancerny', 100, -60, -140, 25),
        mine('imp', 'Austrian infantry', 'imperial', 130, 100, -84, 33), mine('sax', 'Saxon infantry', 'saxon83', 130, 60, -84, 33), mine('bav', 'Bavarian infantry', 'bavar83', 120, 10, -84, 30), mine('lor', 'Lorraine\'s cuirassiers', 'cuirass30', 90, 130, -116, 23), mine('gun', 'Field guns', 'polgun', 20, 34, -72, 4),
      ],
      play: {
        who: 'Jan III Sobieski, King of Poland', goal: { kind: 'take', zone: [0, 160, 34], t: 260 }, time: 262,
        task: 'Take the Grand Vizier\'s tent.',
        brief: 'Vienna has been under siege for two months. The walls are mined and the garrison is eating cats. Kara Mustafa was so sure of the city that he never fortified his camp against this side of the hill. You are on top of the hill, with three thousand lancers who wear wings.',
        tip: 'The infantry clears the vineyards. Save the hussars for open ground below the walls, then let them all go together.',
        zone: [[-170, -170, 180, -56]],
        start: { sob: plan(hold()), hu2: plan(hold()), hu3: plan(hold()), pan: plan(hold()), imp: plan(hold()), sax: plan(hold()), bav: plan(hold()), lor: plan(hold()), gun: plan(hold()) },
        best: { imp: plan(advance(start, [100, 60]), 100, -70, 33), sax: plan(advance(start, [40, 60]), 44, -70, 33), bav: plan(advance(start, [-6, 60]), -6, -70, 30), lor: plan(charge(at(70), [60, 60], [20, 150]), 130, -96, 16), sob: plan(charge(at(64), [-20, 50], [0, 150]), -30, -96, 14), hu2: plan(charge(at(60), [-40, 50], [-6, 160]), -60, -96, 14), hu3: plan(charge(at(68), [-10, 60], [6, 160]), -90, -100, 14), pan: plan(charge(at(76), [-30, 60], [0, 160]), -50, -130, 20), gun: plan(hold(), 20, -62, 5) },
      },
    },
    {
      name: 'The Ottoman army', short: 'Ottomans', color: '#2f7a52', flag: 'ottoman', music: 'ottoman',
      units: [
        theirs('viz', 'Guard of the Grand Vizier', 'janissary', 90, 0, 134, 30, { leader: { name: 'Kara Mustafa', look: 'vizier' }, note: 'He was warned about the hill. He had the messenger removed.' }), theirs('j1', 'Janissaries, 1st division', 'janissary', 130, 60, 62, 33), theirs('j2', 'Janissaries, 14th division', 'janissary', 130, -10, 70, 33), theirs('a1', 'Infantry of Anatolia', 'azab', 140, 110, 76, 35, advance(near(50))), theirs('a2', 'Infantry of Rumelia', 'azab', 140, -70, 62, 35, advance(near(50))),
        theirs('s1', 'Sipahis of the Porte', 'sipahi', 110, -120, 90, 28, charge(near(80))), theirs('s2', 'Sipahis of Anatolia', 'sipahi', 110, -40, 104, 28, charge(near(70))), theirs('s3', 'Sipahis of Rumelia', 'sipahi', 100, 60, 110, 25, charge(near(66))), theirs('tat', 'Crimean Tatars', 'tatar', 90, -170, 120, 23, { note: 'Their khan has been insulted by the Vizier once too often.' }, skirmish(at(60))), theirs('egun', 'Ottoman guns', 'ottgun', 18, 20, 52, 3),
      ],
      play: {
        who: 'Grand Vizier Kara Mustafa', goal: { kind: 'hold', zone: [0, 160, 34], t: 240 }, time: 242,
        task: 'Keep them out of your camp.',
        brief: 'The city will fall in days. Unfortunately an army has just appeared on top of a hill you were told could not be crossed. Most of your guns are pointing at Vienna and so are most of your men. The Tatars on the left are sulking.',
        tip: 'Meet them in the vineyards while they are still coming down in pieces, and leave a wall of muskets in front of the tents.',
        zone: [[-190, 34, 180, 150]],
        start: { viz: plan(hold()), j1: plan(hold(), 120, 130), j2: plan(hold(), -120, 130), a1: plan(hold(), 150, 100), a2: plan(hold(), -151, 102), s1: plan(hold()), s2: plan(hold()), s3: plan(hold()), tat: plan(hold()), egun: plan(hold()) },
        best: { viz: plan(hold(), 0, 128, 36), j1: plan(hold(), 24, 84, 40), j2: plan(hold(), -30, 84, 40), a1: plan(hold(), 70, 90, 35), a2: plan(hold(), -76, 90, 35), s1: plan(charge(near(60)), -90, 120, 28), s2: plan(charge(near(50)), -40, 118, 28), s3: plan(charge(near(50)), 46, 118, 25), tat: plan(skirmish(near(90)), -130, 90, 23), egun: plan(hold(), 0, 74, 5) },
      },
    },
  ],
  numbers: 'About 75,000 came down the hill. Kara Mustafa had around 120,000, but many stayed in the trenches in front of the city.',
  after: 'The infantry fought through the vineyards all day. At five in the afternoon some eighteen thousand horsemen came down the slope, the largest cavalry charge ever made, and it was over before dark. Sobieski wrote to his wife from the Vizier\'s own tent. Kara Mustafa was strangled with a silk cord on Christmas Day, by order of the Sultan.',
};

export const culloden: Battle = {
  id: 'culloden', name: 'Culloden', date: '16 April 1746', day: [4, 16], year: 1746, place: 'Drummossie Moor, near Inverness', era: 'Jacobite Rising', men: 8,
  field: {
    size: 420, geo: [57.4775, -4.0925, 250, 2.4], relief: 0.4, biome: 'moor', sky: 'storm', hours: [12.9, 14.2], wind: 1, weather: 'rain', forest: 0.12, forestKind: ['pine', 'birch'], bushes: 3, rocks: 1,
    edits: [{ t: 'level', at: [0, 0], r: 230, k: 0.75 }],
    paint: [
      { t: 'marsh', poly: [[-130, -10], [-50, -16], [-40, 30], [-120, 36]] }, { t: 'marsh', poly: [[-10, 18], [40, 14], [44, 40], [-6, 44]] }, { t: 'wall', pts: [[92, 130], [90, 40], [92, -30]] }, { t: 'wall', pts: [[92, -30], [200, -34]] }, { t: 'wall', pts: [[92, 60], [200, 58]] }, { t: 'wall', pts: [[-150, 120], [-90, 116]] }, { t: 'road', pts: [[-20, -210], [-26, -80], [-34, 60], [-20, 210]], w: 4 },
      ...houses('hut', [70, -10, 10, 5, 8, 2], [130, 10, -14, 5, 8, 2]), { t: 'house', at: [74, 4], w: 5, l: 8, h: 2, rot: 80, style: 'hut' }, { t: 'crop', poly: [[100, -26], [190, -28], [194, 50], [100, 52]], crop: 'bare' }, { t: 'crop', poly: [[-200, -120], [-100, -126], [-96, -50], [-204, -46]], crop: 'heather' },
    ],
  },
  sides: [
    {
      name: 'The government army', short: 'Government', color: '#b0342b', flag: 'britain', banners: { bar: 'foot:IV:#24407e', mun: 'foot:XXXVII:#e3c04a', sco: 'foot:XXI:#24407e', pri: 'foot:XIV:#d9c08a', roy: 'foot:I:#24407e', wol: 'foot:VIII:#24407e', sem: 'foot:XXV:#e3c04a' }, music: 'grenadiers',
      units: [
        mine('bar', 'Barrell\'s 4th Foot', 'redcoat', 90, 62, -62, 30, { note: 'They stand on the left, where it will be worst.' }), mine('mun', 'Munro\'s 37th Foot', 'redcoat', 90, 34, -62, 30), mine('sco', 'Royal Scots Fusiliers', 'redcoat', 90, 6, -62, 30), mine('pri', 'Price\'s 14th Foot', 'redcoat', 90, -22, -62, 30), mine('roy', 'The Royals', 'redgren', 90, -50, -62, 30),
        mine('wol', 'Wolfe\'s 8th Foot', 'redcoat', 90, 60, -94, 30), mine('sem', 'Sempill\'s 25th Foot', 'redcoat', 90, 20, -94, 30), mine('bli', 'Bligh\'s 20th Foot', 'redcoat', 90, -24, -94, 30, { leader: { name: 'The Duke of Cumberland', look: 'britoff' } }), mine('gun', 'Royal Artillery', 'brit18gun', 30, 6, -48, 6), mine('dra', 'Cobham\'s dragoons', 'dragoon46', 60, 110, -80, 15),
      ],
      play: {
        who: 'William, Duke of Cumberland', goal: { kind: 'rout', share: 0.7 }, time: 200,
        task: 'Break the Jacobite army.',
        brief: 'Twice now, regular infantry has run from the Highland charge. You have spent the winter teaching them something new: do not stab the man in front of you, stab the one attacking your neighbour, under his raised sword arm. The clans marched all night, had one biscuit each, and the sleet is in their faces.',
        tip: 'One volley at long range does little. Two at twenty paces do a great deal. A regiment on the end can shoot along their front.',
        zone: [[-150, -160, 88, -36], [88, -160, 160, -40]],
        start: { bar: plan(hold(), 96, -44, 9), mun: plan(hold(), 48, -44, 9), sco: plan(hold(), 0, -44, 9), pri: plan(hold(), -48, -44, 9), roy: plan(hold(), -96, -44, 9), wol: plan(hold(), 60, -130, 9), sem: plan(hold(), 20, -130, 9), bli: plan(hold(), -24, -130, 9), gun: plan(hold(), 6, -110), dra: plan(hold()) },
        best: { bar: plan(hold(), 58, -58, 30), mun: plan(hold(), 31, -58, 30), sco: plan(hold(), 4, -58, 30), pri: plan(hold(), -23, -58, 30), roy: plan(hold(), -50, -58, 30), wol: plan(hold(), 80, -42, 30, 300), sem: plan(hold(), 44, -74, 30), bli: plan(hold(), 10, -74, 30), gun: plan(hold(), 4, -46, 10), dra: plan(charge(at(70)), 124, -70, 12) },
      },
    },
    {
      name: 'The Jacobite army', short: 'Jacobites', color: '#3a6a4a', flag: 'jacobite', banners: { iri: 'irish', app: 'appin', eco: 'whitecross:#2c4a8e:#2c4a8e:1' }, music: 'cockade',
      units: [
        theirs('ath', 'Atholl Brigade', 'highlander', 100, 72, 66, 25, charge(at(22))), theirs('cam', 'Camerons', 'highlander', 100, 44, 66, 25, charge(at(20))), theirs('app', 'Stewarts of Appin', 'highlander', 90, 18, 68, 23, charge(at(20))), theirs('cha', 'Clan Chattan', 'highlander', 100, -10, 68, 25, { note: 'They got tired of being shot at and went first.' }, charge(at(16))), theirs('fra', 'Frasers of Lovat', 'highlander', 80, -36, 70, 20, charge(at(22))), theirs('mac', 'MacDonalds', 'highlander', 110, -92, 74, 28, { note: 'They always stand on the right. Today they were put on the left.' }, advance(at(26), [-80, 10]), charge(at(60))),
        theirs('eco', 'Royal Écossais', 'ecossais46', 80, 20, 104, 27, advance(at(40))), theirs('iri', 'Irish Piquets', 'piquet46', 70, -40, 104, 23, { leader: { name: 'Prince Charles', look: 'prince' }, note: 'He picked this field himself. Nobody else would have.' }, advance(at(60))), theirs('egun', 'Jacobite guns', 'jacgun', 20, 4, 56, 4),
      ],
      play: {
        who: 'Prince Charles Edward Stuart', goal: { kind: 'rout', share: 0.6 }, time: 200,
        task: 'Break the government army.',
        brief: 'Your men are starving and asleep on their feet. Lord George Murray says this moor is the worst place in Scotland to charge across, and he has won all your battles so far. Behind you is Inverness and the last of the oatmeal. In front, sleet, bog and nine thousand muskets.',
        tip: 'The longer you stand, the more the cannon take. Go together, go fast, and aim at the end of the line.',
        zone: [[-150, 40, 88, 170]],
        start: { ath: plan(hold()), cam: plan(hold()), app: plan(hold()), cha: plan(hold()), fra: plan(hold()), mac: plan(hold()), eco: plan(hold()), iri: plan(hold()), egun: plan(hold()) },
        best: { ath: plan(charge(at(3)), 74, 46, 20), cam: plan(charge(at(3)), 52, 46, 20), app: plan(charge(at(3)), 30, 46, 18), cha: plan(charge(at(3)), 8, 46, 20), fra: plan(charge(at(3)), -14, 46, 18), mac: plan(charge(), -40, 46, 22), eco: plan(advance(at(4)), 50, 62, 27), iri: plan(advance(at(4)), 14, 62, 23), egun: plan(hold(), -20, 42, 6) },
      },
    },
  ],
  numbers: 'About 7,800 government troops against 5,500 Jacobites. Up to 2,000 Jacobites died in under an hour. The army reported 50 killed.',
  after: 'The clans stood under cannon fire for longer than anyone should, then charged through bog and grapeshot. Some reached Barrell\'s regiment and cut into it, and died there. The rest was a chase. Charles escaped to Skye dressed as a maid. Tartan and bagpipes were restricted, the chiefs lost their power, and the emptying of the Highlands began.',
};

export const plassey: Battle = {
  id: 'plassey', name: 'Plassey', date: '23 June 1757', day: [6, 23], year: 1757, place: 'Palashi, Bengal', era: 'Seven Years\' War', men: 12,
  field: {
    size: 480, geo: [23.79, 88.255, 0, 4], relief: 0.1, biome: 'india', sky: 'storm', hours: [14, 17], haze: 1.6, weather: 'rain', wind: 0.6, forest: 0.18, forestKind: ['mango', 'palm'], bushes: 4, rocks: 0,
    edits: [{ t: 'level', at: [0, 0], r: 260, k: 0.95 }, { t: 'ridge', pts: [[-6, 36], [-10, 60], [6, 76], [32, 74], [44, 56]], w: 6, h: 2.2 }],
    paint: [
      { t: 'sea', edge: 'w', at: 168, wob: 8, wide: 150 }, { t: 'wood', poly: [[-78, -196], [112, -196], [112, -66], [-78, -66]], n: 58, kind: 'mango' }, { t: 'breastwork', pts: [[-82, -58], [16, -60], [114, -58]], style: 'earth' }, { t: 'breastwork', pts: [[-84, -190], [-84, -60]], style: 'earth' },
      { t: 'river', pts: [[8, 52], [28, 54]], w: 22, d: 1.6 }, { t: 'river', pts: [[70, 6], [80, 8]], w: 14, d: 1.4 }, { t: 'mud', poly: [[-60, -30], [60, -34], [70, 20], [-70, 24]] }, { t: 'crop', poly: [[-170, -40], [-90, -44], [-86, 60], [-166, 66]], crop: 'plough' }, { t: 'crop', poly: [[-60, 90], [60, 96], [54, 150], [-66, 146]], crop: 'stubble' },
      { t: 'breastwork', pts: [[130, 182], [60, 178], [-40, 180]], style: 'earth' }, ...houses('lodge', [140, -32, 200, 12, 9, 5]), ...houses('mud', [-150, -150, 10, 6, 9, 2.8], [-134, -164, 60, 6, 8, 2.6], [-160, -170, 100, 6, 9, 2.8], [-142, -138, 30, 5, 7, 2.6]), { t: 'trees', at: [[-146, -146], [-130, -178], [148, 40], [150, 96], [-110, 120], [90, 130]], kind: 'palm' }, ...props('tentround', [20, 206], [44, 212], [-10, 208], [70, 204]), ...props('otag', [0, 226, 0]), ...props('boat', [160, -80, 80], [162, -96, 95], [159, -112, 84]), ...props('cart', [30, -90, 40], [60, -96, 100]), ...props('barrels', [0, -72], [44, -72]),
      { t: 'road', pts: [[-240, -90], [-120, -96], [-90, -40], [-70, 60], [-50, 240]], w: 5 },
    ],
  },
  sides: [
    {
      name: 'The East India Company', short: 'British', color: '#b0342b', flag: 'eic', banners: { f39: 'foot:XXXIX:#2f6a45' }, music: 'grenadiers',
      units: [
        mine('f39', '39th Foot', 'redcoat', 40, 10, -66, 14, { leader: { name: 'Robert Clive', look: 'britoff' }, note: 'Primus in Indis, their colours will say, first in India. They are here because the Company hired them.' }), mine('eur', 'Madras and Bengal Europeans', 'redcoat', 46, 44, -66, 16, { note: 'The Company\'s own white soldiers.' }), mine('sp1', 'Madras sepoys', 'sepoy', 60, 86, -66, 20), mine('sp2', 'Bengal sepoys', 'sepoy', 60, -28, -66, 20, { note: 'The new Red Battalion, six months old.' }), mine('sp3', 'Sepoys of the left', 'sepoy', 56, -62, -72, 19),
        mine('g1', 'Right-hand guns', 'eicgun', 15, -10, -64, 3, { note: 'The gunners brought tarpaulins. It will turn out to matter.' }), mine('g2', 'Left-hand guns', 'eicgun', 15, 64, -64, 3, { note: 'Fifty sailors help to pull them.' }),
      ],
      play: {
        who: 'Colonel Robert Clive', goal: { kind: 'take', zone: [18, 60, 24], t: 230 }, time: 232,
        task: 'Take the pond and its earth bank, where the French guns are.',
        brief: 'You have 3,000 men in a mango orchard with a mud wall round it. The Nawab of Bengal has 50,000 in a half circle around you. One of his generals, Mir Jafar, has a signed agreement with you to change sides, and has sent word that he will. He has been sending word for weeks. If he does not, you have marched here to be wiped out. It has just started to rain.',
        tip: 'His cavalry has to cross open mud to reach you, and wet powder does not burn. Let them come to the wall first, and go forward when they are gone.',
        zone: [[-78, -190, 112, -56]],
        start: { f39: plan(hold(), 10, -110, 8), eur: plan(hold(), 44, -110, 8), sp1: plan(hold(), 86, -110, 8), sp2: plan(hold(), -30, -110, 8), sp3: plan(hold(), -64, -110, 8), g1: plan(hold(), 0, -60, 3), g2: plan(hold(), 40, -60, 3) },
        best: { f39: plan(advance(at(110), [16, 20], [18, 60]), 10, -60, 14), eur: plan(advance(at(110), [36, 20], [24, 60]), 44, -60, 16), sp1: plan(advance(at(110), [60, 30]), 86, -60, 20), sp2: plan(advance(at(110), [-10, 30]), -30, -60, 20), sp3: plan(hold(), -64, -60, 19), g1: plan(hold(), -10, -60, 3), g2: plan(hold(), 64, -60, 3) },
      },
    },
    {
      name: 'The Nawab of Bengal', short: 'Bengal', color: '#2f7a5a', flag: 'bengal', music: 'india',
      units: [
        theirs('mir', 'Mir Madan\'s horse', 'mughalcav', 130, -20, 100, 34, { leader: { name: 'Mir Madan', look: 'e_lodi' }, note: 'The one general whose loyalty nobody has asked about, because nobody had to.' }, charge(at(10))), theirs('mi2', 'Horse of Bahadur Khan', 'mughalcav', 110, 70, 104, 32, charge(at(26))),
        theirs('moh', 'Mohan Lal\'s swordsmen', 'nawabfoot', 160, -56, 60, 32, { leader: { name: 'Mohan Lal', look: 'saracen' } }, charge(at(48))), theirs('mo2', 'Bengal swordsmen', 'nawabfoot', 150, 92, 60, 30, charge(at(64))), theirs('mat', 'Matchlockmen at the pond', 'nawabgun', 100, 22, 86, 28), theirs('ma2', 'Matchlockmen of the left', 'nawabgun', 90, -26, 34, 26, hold()),
        theirs('stf', 'St Frais and his Frenchmen', 'stfrais', 20, 18, 34, 4, { note: 'Fifty Frenchmen from Chandernagore, which the British burned in March. They have their own reasons for being here.' }), theirs('gun', 'The Nawab\'s heavy guns', 'nawabcannon', 12, 84, 40, 3, { note: 'Each one sits on a stage six feet high, pulled by forty oxen and pushed by an elephant.' }),
        theirs('jaf', 'Mir Jafar\'s division', 'mughalbow', 90, -196, 40, 30, { face: 90, fixed: true, note: 'He commands a third of the army. He has not moved all morning, and he has not said why.' }), theirs('yar', 'Yar Lutuf Khan\'s division', 'nawabfoot', 90, -200, -40, 26, { face: 90, fixed: true, note: 'Also standing still.' }), theirs('dur', 'Rai Durlabh\'s division', 'nawabfoot', 90, -150, 130, 26, { face: 130, fixed: true, note: 'Standing still as well.' }),
      ],
      play: {
        who: 'Siraj ud-Daulah, Nawab of Bengal', goal: { kind: 'take', zone: [16, -96, 30], t: 230 }, time: 232,
        task: 'Take the mango grove.',
        brief: 'You are twenty-four and have ruled Bengal, the richest province in India, for fourteen months. Fifty thousand men stood in line this morning. More than half of them belong to three generals who are not answering your messages. What you really have is Mir Madan, Mohan Lal and a few Frenchmen, and that should still be enough. The clouds are coming up. Nobody has covered the powder.',
        tip: 'Do not count on the men who are standing still. One wave after another will be shot down at the wall, so everybody who is still yours has to reach it together.',
        zone: [[-110, 26, 150, 160]],
        start: { mir: plan(charge()), mi2: plan(charge(at(30))), moh: plan(charge(at(50))), mo2: plan(charge(at(70))), mat: plan(hold()), ma2: plan(hold()), stf: plan(hold()), gun: plan(hold()) },
        best: { mir: plan(charge(at(22), [-96, 0]), -80, 60, 28), mi2: plan(charge(at(24), [110, 0]), 120, 60, 24), moh: plan(charge(at(4)), -30, 34, 36), mo2: plan(charge(at(4)), 60, 34, 34), mat: plan(advance(at(6)), 16, 90, 28), ma2: plan(advance(at(2)), -70, 34, 26), stf: plan(hold(), 18, 32, 4), gun: plan(hold(), 96, 40, 3) },
      },
    },
  ],
  numbers: 'About 3,000 on the British side, two thirds of them Indian sepoys, against around 50,000, of whom perhaps 12,000 fought. The Company lost 22 killed. The Nawab lost about 500.',
  after: 'At noon it rained for half an hour and the Nawab\'s powder was soaked. Mir Madan thought the British guns must be wet too and charged them. They had been covered. He was killed, the Nawab asked Mir Jafar for advice, and Mir Jafar told him to call the army back. Siraj ud-Daulah was caught and killed nine days later. Mir Jafar got his throne and paid for it with most of the treasury, and a trading company found that it owned a country.',
};

export const leuthen: Battle = {
  id: 'leuthen', name: 'Leuthen', date: '5 December 1757', day: [12, 5], year: 1757, place: 'Leuthen, Silesia', era: 'Seven Years\' War', men: 45,
  field: {
    size: 480, geo: [51.147, 16.77, 10, 7], relief: 0.3, biome: 'snow', sky: 'frost', hours: [13.2, 16.2], skies: [{ h: 13.2, sky: 'frost' }, { h: 14.8, sky: 'frost' }, { h: 15.6, sky: 'sunset', k: 0.85 }, { h: 16.3, sky: 'nightfall', k: 1.15 }], wind: 0.4, forest: 0.25, forestKind: ['snowpine', 'bare'], bushes: 1, rocks: 0.1,
    edits: [{ t: 'level', at: [0, 20], r: 250, k: 0.85 }, { t: 'ridge', pts: [[130, -160], [150, -20], [140, 120]], w: 50, h: 7 }],
    paint: [
      ...houses('frame', [-34, 84, 6], [-50, 96, -12], [-30, 108, 30], [-60, 112, 84], [-44, 124, 4], [-72, 98, -30], [-22, 126, 12], [-70, 130, 60]), { t: 'house', at: [-46, 146], w: 8, l: 16, h: 6, rot: 4, style: 'church' }, { t: 'wall', pts: [[-64, 136], [-28, 134]] }, { t: 'wall', pts: [[-28, 134], [-26, 160]].reverse() as [number, number][] }, { t: 'road', pts: [[-30, -240], [-20, -60], [-40, 100], [-34, 240]], w: 5 }, { t: 'road', pts: [[240, 90], [60, 96], [-40, 102], [-240, 110]], w: 5 },
      { t: 'wood', poly: [[-120, -40], [-70, -44], [-66, -10], [-116, -4]], n: 60, kind: 'snowpine' }, { t: 'wood', poly: [[-240, 120], [-160, 116], [-156, 240], [-240, 240]], n: 34, kind: 'snowpine' }, { t: 'trees', at: [[80, 60], [96, 20], [70, 150], [-140, 60], [30, -100]], kind: 'bare' },
    ],
  },
  sides: [
    {
      name: 'Prussia', short: 'Prussians', color: '#2c4470', flag: 'prussia', music: 'prussia',
      units: [
        mine('gre', 'Grenadiers of Wedel', 'prussgren', 110, -20, -80, 37), mine('mey', 'Regiment Meyerinck', 'prussian', 110, 14, -96, 37), mine('itz', 'Regiment Itzenplitz', 'prussian', 110, 48, -112, 37), mine('gar', 'The Guard battalions', 'prussian', 110, -10, -120, 37, { leader: { name: 'Frederick II', look: 'frederick' }, note: 'He told his officers last night that anyone who wanted to leave could go now. Nobody did.' }), mine('for', 'Regiment Forcade', 'prussian', 110, 30, -136, 37),
        mine('zie', 'Zieten\'s cuirassiers', 'prusscav', 100, -60, -100, 25), mine('dri', 'Driesen\'s cuirassiers', 'prusscav', 100, 110, -100, 25), mine('hus', 'Zieten\'s hussars', 'prusshus', 70, -90, -130, 18), mine('gun', 'Heavy guns from Glogau', 'prussgun', 24, 20, -70, 4),
      ],
      play: {
        who: 'Frederick II of Prussia', goal: { kind: 'rout', share: 0.65 }, time: 260,
        task: 'Break the Austrian army.',
        brief: 'You are outnumbered two to one. The Austrian line is four miles long, facing the way you came from. A row of low hills hides most of the plain in front of them. You have hunted hares here in peacetime and know every one of those hills.',
        tip: 'An army four miles long can only fight with the end you are standing on. Go and stand on the end.',
        zone: [[-130, -200, 200, -50], [96, -50, 200, 180]],
        start: { gre: plan(hold(), 110, 20, 37, 270), mey: plan(hold(), 110, 60, 37, 270), itz: plan(hold(), 110, 100, 37, 270), gar: plan(hold(), 130, 40, 37, 270), for: plan(hold(), 130, 80, 37, 270), zie: plan(hold(), 120, -20, 25, 270), dri: plan(hold(), 120, 140, 25, 270), hus: plan(hold(), 150, 160, 18, 270), gun: plan(hold(), 100, 80, 6, 270) },
        best: { gre: plan(advance(), 0, -56, 37), mey: plan(advance(at(8)), 32, -64, 37), itz: plan(advance(at(16)), 62, -76, 37), gar: plan(advance(at(14)), 0, -84, 37), for: plan(advance(at(24)), 36, -96, 37), zie: plan(charge(at(30)), -50, -70, 25), dri: plan(charge(at(110)), 120, -60, 25), hus: plan(charge(at(50)), -80, -90, 18), gun: plan(hold(), 100, -60, 4, 320) },
      },
    },
    {
      name: 'Austria', short: 'Austrians', color: '#a08a4a', flag: 'austria', banners: { wur: 'wurttemberg', bav: 'bavaria' }, music: 'austria',
      units: [
        theirs('wur', 'Württembergers', 'wurttem57', 130, 6, 0, 33, { face: 90, note: 'Protestants, on the side of a Catholic empress. They are not enthusiastic.' }, hold(start)), theirs('bav', 'Bavarians', 'bavarian57', 130, -20, 14, 33, { face: 90 }, advance(near(60))), theirs('nad', 'Nádasdy\'s infantry', 'austrian', 130, 6, 36, 33, { face: 90, note: 'He has sent the Prince ten messages about what is coming. No answer.' }, advance(near(50))), theirs('cen', 'Colloredo\'s infantry', 'austrian', 130, 6, 74, 33, { face: 90 }, advance(at(50), [0, 50])), theirs('ce2', 'Regiment Harrach', 'austrian', 120, 6, 112, 30, { face: 90, leader: { name: 'Prince Charles', look: 'austoff' } }, advance(at(66), [-20, 70])), theirs('luc', 'Lucchesi\'s infantry', 'austrian', 130, 6, 150, 33, { face: 90 }, advance(at(84), [10, 90])),
        theirs('egre', 'Austrian grenadiers', 'austgren', 90, -40, 60, 30, { face: 90 }, advance(at(40), [-20, 30])), theirs('ca1', 'Nádasdy\'s cuirassiers', 'austcav', 90, -60, 10, 23, { face: 90 }, charge(near(80))), theirs('ca2', 'Lucchesi\'s cuirassiers', 'austcav', 110, 20, 190, 28, { face: 90 }, charge(at(110), [90, 60])), theirs('egun', 'Austrian guns', 'austgun', 25, 24, 60, 5, { face: 90 }),
      ],
      play: {
        who: 'Prince Charles of Lorraine', goal: { kind: 'hold', zone: [-40, 104, 38], t: 250 }, time: 252,
        task: 'Hold the village of Leuthen.',
        brief: 'You have twice the men and the ground is flat. The little king has marched off to the south behind some hills, and your officers think he is retreating. Your left wing keeps sending messengers who say he is not. Your brother is the Emperor, which is how you got this job.',
        tip: 'Believe the messengers. Turn the line to face the south, and use the houses and the churchyard.',
        zone: [[-150, 0, 60, 200]],
        start: { wur: plan(hold()), bav: plan(hold()), nad: plan(hold()), cen: plan(hold()), ce2: plan(hold()), luc: plan(hold()), egre: plan(hold()), ca1: plan(hold()), ca2: plan(hold()), egun: plan(hold()) },
        best: { wur: plan(hold(), -10, 40, 40, 180), bav: plan(hold(), -50, 40, 40, 180), nad: plan(hold(), 30, 44, 40, 180), cen: plan(hold(), -20, 78, 36, 180), ce2: plan(hold(), -60, 80, 36, 180), luc: plan(hold(), 24, 84, 36, 180), egre: plan(hold(), -44, 130, 30, 180), ca1: plan(charge(near(50)), -110, 60, 23, 180), ca2: plan(charge(near(50)), 50, 90, 23, 180), egun: plan(hold(), -10, 26, 6, 180) },
      },
    },
  ],
  numbers: '35,000 Prussians against 65,000 Austrians. The Austrians lost 22,000, more than half of them prisoners. The Prussians lost 6,400.',
  after: 'The Prussians marched across the Austrian front behind the hills, in perfect order, then wheeled and hit the left end of the line with everything. The Austrians tried to turn around regiment by regiment and jammed up in the village, thirty ranks deep in places. That night someone in the snow began to sing a hymn, and 25,000 men joined in.',
};

export const bunkerhill: Battle = {
  id: 'bunkerhill', name: 'Bunker Hill', date: '17 June 1775', day: [6, 17], year: 1775, place: 'Charlestown, Massachusetts', era: 'American Revolution', men: 3,
  field: {
    size: 420, geo: [42.3762, -71.0608, 130, 1.8], relief: 0.15, biome: 'meadow', sky: 'hot', hours: [15, 17.3], wind: 0.3, weather: 'ash', forest: 0.12, forestKind: ['oak', 'beech'], bushes: 3, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 0], r: 240, k: 0.95 }, { t: 'hill', at: [-20, -80], r: 110, h: 15, flat: 0.25 }, { t: 'hill', at: [-30, -200], r: 90, h: 18, flat: 0.2 }],
    paint: [
      { t: 'sea', edge: 'w', at: 178, wob: 6 }, { t: 'breastwork', pts: [[-46, -88], [-46, -62], [-10, -56], [6, -62], [6, -86]], style: 'earth' }, { t: 'breastwork', pts: [[8, -66], [54, -70]], style: 'earth' }, { t: 'fence', pts: [[72, -96], [120, -100], [168, -104]] }, { t: 'fence', pts: [[72, -92], [120, -96], [168, -100]] }, { t: 'fence', pts: [[-90, 10], [10, 4], [110, 12]] }, { t: 'fence', pts: [[30, -30], [90, -34], [160, -30]], style: '' },
      { t: 'crop', poly: [[-80, 16], [30, 12], [34, 70], [-86, 74]], crop: 'wheat' }, { t: 'crop', poly: [[50, 18], [150, 20], [152, 80], [54, 76]], crop: 'wheat' }, { t: 'road', pts: [[-90, -210], [-80, -60], [-100, 60], [-90, 210]], w: 4 },
      ...houses('ruin', [-130, 30, 10, 7, 8, 4], [-146, 12, -8, 7, 8, 4], [-128, 6, 80, 7, 8, 4], [-150, 44, 20, 7, 9, 4], [-168, 24, 0, 7, 8, 4], [-136, 62, 84, 7, 8, 4], [-160, 70, 12, 8, 9, 4]), ...houses('frame', [-176, 50, 6, 6, 8, 5], [-120, 84, -20, 6, 8, 5], [-150, 92, 10, 6, 8, 5]), { t: 'house', at: [-140, -14], w: 7, l: 13, h: 5, rot: 6, style: 'church' }, ...props('haystack', [90, -84], [120, -86], [150, -90], [100, 40], [20, 50]),
    ],
  },
  sides: [
    {
      name: 'New England militia', short: 'Americans', color: '#3f6a48', flag: 'newengland', music: 'yankee',
      units: [
        mine('pre', 'Prescott\'s men', 'militia76', 110, -20, -70, 37, { leader: { name: 'William Prescott', look: 'militia76' }, note: 'They dug all night. Each has about fifteen shots.' }), mine('brk', 'Brewer and Nixon', 'militia76', 90, 30, -76, 40), mine('kno', 'Knowlton\'s Connecticut men', 'militia76', 90, 92, -104, 40), mine('sta', 'Stark\'s New Hampshire men', 'militia76', 110, 140, -108, 48, { note: 'He put a stake in the ground forty paces out. Nobody shoots before they pass it.' }), mine('put', 'Putnam\'s men', 'militia76', 90, 10, -120, 45), mine('lit', 'Little\'s regiment', 'militia76', 80, -80, -90, 40), mine('gun', 'Two cannon', 'am18gun', 10, 62, -80, 2),
      ],
      play: {
        who: 'William Prescott and Israel Putnam', goal: { kind: 'hold', zone: [-20, -74, 27], t: 235 }, time: 237,
        task: 'Hold the redoubt.',
        brief: 'You were told to fortify Bunker Hill and in the dark you fortified Breed\'s Hill, which is closer to the British. They noticed. Two thousand regulars have rowed across from Boston and are forming neat lines below you. You have a square of dirt, a rail fence stuffed with hay, and very little powder.',
        tip: 'Fill the gap between the earthwork and the beach first. The British are going to look for it.',
        zone: [[-110, -170, 172, -50]],
        start: { pre: plan(hold(), -30, -136, 37), brk: plan(hold(), 16, -135, 40), kno: plan(hold(), 58, -140, 40), sta: plan(hold(), 10, -164, 48), put: plan(hold(), -76, -140, 40), lit: plan(hold(), -50, -164), gun: plan(hold(), -10, -118, 2) },
        best: { pre: plan(hold(), -24, -63, 38), brk: plan(hold(), 30, -72, 44), kno: plan(hold(), 94, -101, 44), sta: plan(hold(), 142, -105, 48), put: plan(advance(once('pre', 'breaks'), [-20, -80]), -14, -96, 40), lit: plan(hold(), -62, -74, 34), gun: plan(hold(), 62, -76, 2) },
      },
    },
    {
      name: 'The British army', short: 'British', color: '#b0342b', flag: 'britain', banners: { r5: 'foot:V:#5f7a4a', r52: 'foot:LII:#d9c08a', r38: 'foot:XXXVIII:#e3c04a', r43: 'foot:XLIII:#efebe0', r47: 'foot:XLVII:#efebe0', r63: 'foot:LXIII:#2a5a40' }, music: 'grenadiers',
      units: [
        theirs('lig', 'Light infantry', 'british76', 100, 156, 60, 34, { note: 'They are to run along the beach where there is no wall.' }, advance(at(2), [158, -60])), theirs('gre', 'Grenadiers', 'redgren', 110, 100, 60, 37, { leader: { name: 'William Howe', look: 'britoff' }, note: 'His servant is walking beside him with a decanter of wine.' }, advance(at(6), [100, -60])), theirs('r5', '5th Foot', 'british76', 100, 60, 76, 34, advance(at(14), [70, -40])), theirs('r52', '52nd Foot', 'british76', 100, 100, 90, 34, advance(at(60), [110, -40])),
        theirs('r38', '38th Foot', 'british76', 100, 10, 60, 34, advance(at(30))), theirs('r43', '43rd Foot', 'british76', 100, 30, 90, 34, advance(at(80))), theirs('r47', '47th Foot', 'british76', 100, -50, 64, 34, advance(at(50))), theirs('mar', '1st Marines', 'british76', 110, -40, 96, 37, advance(at(110))), theirs('r63', '63rd Foot', 'british76', 100, 0, 130, 34, advance(at(130))), theirs('egun', 'Royal Artillery', 'brit18gun', 10, 30, 40, 2),
      ],
      play: {
        who: 'General William Howe', goal: { kind: 'take', zone: [-20, -74, 27], t: 235 }, time: 237,
        task: 'Take the redoubt on the hill.',
        brief: 'Farmers have built a fort overnight in full view of Boston. You could land behind them and starve them out. General Gage wants a proper attack uphill, so that everybody sees what regular infantry does to a mob. The packs weigh sixty pounds and the wrong cannonballs have been sent over.',
        tip: 'They have few bullets. Attack in columns at one point and keep feeding it. The rail fence is stronger than it looks.',
        zone: [[-110, 24, 172, 170]],
        start: { lig: plan(hold()), gre: plan(hold()), r5: plan(hold()), r52: plan(hold()), r38: plan(hold()), r43: plan(hold()), r47: plan(hold()), mar: plan(hold()), r63: plan(hold()), egun: plan(hold()) },
        best: { lig: plan(advance(at(40), [150, -50]), 150, 60, 34), gre: plan(charge(at(30)), -6, 50, 24), r5: plan(advance(at(6)), 34, 40, 34), r52: plan(charge(at(50)), 14, 60, 24), r38: plan(charge(at(24)), -36, 44, 24), r43: plan(charge(at(60)), -20, 70, 24), r47: plan(charge(at(30)), -66, 44, 24), mar: plan(charge(at(44)), -52, 64, 24), r63: plan(charge(at(80)), -20, 90, 24), egun: plan(hold(), 10, 30, 4) },
      },
    },
  ],
  numbers: 'About 2,400 British soldiers and 1,500 Americans on the hill at once. The British lost over 1,000 men, including nearly a hundred officers. The Americans lost 450.',
  after: 'Two attacks were shot to pieces at close range. The third went straight for the redoubt just as the powder ran out, and it ended with bayonets against rocks. The British kept the hill. "A dear bought victory," wrote General Clinton, "another such would have ruined us." Washington took command of the rebels two weeks later.',
};

export const trenton: Battle = {
  id: 'trenton', name: 'Trenton', date: '26 December 1776', day: [12, 26], year: 1776, place: 'Trenton, New Jersey', era: 'American Revolution', men: 4,
  field: {
    size: 400, geo: [40.2215, -74.765, 170, 2], relief: 0.2, biome: 'snow', sky: 'storm', hours: [8.2, 9.5], skies: [{ h: 8.2, sky: 'storm', k: 1.08, low: 0.3 }], haze: 2.4, wind: 1, weather: 'snow', forest: 0.35, forestKind: ['bare', 'snowpine'], bushes: 1.5, rocks: 0.2,
    edits: [{ t: 'level', at: [0, 20], r: 220, k: 0.9 }, { t: 'tilt', dir: 180, from: 30, to: 170, h: 9 }],
    paint: [
      { t: 'road', pts: [[4, -200], [6, -70], [16, 20], [20, 128]], w: 6 }, { t: 'road', pts: [[4, -80], [-20, -50], [-26, 40], [-30, 200]], w: 6 }, { t: 'road', pts: [[-200, 60], [-90, 70], [20, 74]], w: 5 }, { t: 'river', pts: [[-200, 142], [-90, 136], [20, 146], [200, 130]], w: 11, d: 2.2 }, { t: 'bridge', from: [-29, 128], to: [-30, 152], w: 5, style: 'stone' },
      ...houses('farm', [-6, -40, 4], [-8, -16, -3], [-4, 10, 2], [-6, 36, 0], [-6, 60, 4]), ...houses('frame', [30, -36, 2, 6, 9, 4.6], [32, -10, -3, 6, 9, 4.6], [34, 16, 4, 6, 9, 4.6], [36, 42, 0, 6, 9, 4.6], [36, 94, 2, 6, 9, 4.6]), ...houses('brick', [-42, -30, 3, 6, 9, 4.8], [-44, -4, -2, 6, 9, 4.8], [-46, 22, 4, 6, 9, 4.8], [-48, 48, 0, 6, 9, 4.8], [-50, 92, 3, 6, 9, 4.8]), { t: 'house', at: [-72, 40], w: 8, l: 15, h: 5.4, rot: 8, style: 'church' }, { t: 'house', at: [-84, 96], w: 9, l: 20, h: 5.4, rot: 86, style: 'stone' },
      { t: 'fence', pts: [[52, -50], [54, 30], [56, 110]] }, { t: 'fence', pts: [[-66, -50], [-68, 0]], style: 'picket' }, { t: 'trees', at: [[74, 20], [84, 20], [94, 20], [74, 32], [84, 32], [94, 32], [104, 26], [74, 44], [84, 44], [94, 44], [104, 40], [114, 34]], kind: 'bare' }, ...props('cart', [12, 80], [-20, 104]), ...props('barrels', [24, 60], [-14, 30]),
    ],
  },
  sides: [
    {
      name: 'The Continental Army', short: 'Americans', color: '#2f5da8', flag: 'grandunion', music: 'yankee',
      units: [
        mine('was', 'Washington and Stirling\'s brigade', 'continental', 90, 10, -100, 45, { leader: { name: 'George Washington', look: 'washington' }, note: 'He looked at his watch when the first gun fired. Eight o\'clock.' }), mine('ste', 'Stephen\'s Virginians', 'continental', 80, 60, -96, 40), mine('fer', 'Fermoy\'s brigade', 'continental', 80, 100, -84, 40), mine('mer', 'Mercer\'s brigade', 'continental', 80, -56, -92, 40), mine('sul', 'Sullivan\'s division', 'continental', 100, -128, 0, 40, { face: 270, note: 'He sent word that the muskets are wet. The answer was to use the bayonet.' }), mine('glo', 'Glover\'s Marbleheaders', 'continental', 80, -128, 40, 40, { face: 270, note: 'Fishermen. They rowed the whole army across last night.' }),
        mine('ham', 'Hamilton\'s guns', 'am18gun', 10, 6, -74, 2, { leader: { name: 'Alexander Hamilton', look: 'gunner76' } }), mine('for', 'Forrest\'s guns', 'am18gun', 10, -22, -74, 2),
      ],
      play: {
        who: 'George Washington', goal: { kind: 'rout', share: 0.8 }, time: 170,
        task: 'Capture or scatter the garrison.',
        brief: 'Most of your army goes home on New Year\'s Day, when its contracts run out. So you have rowed 2,400 men across a river full of ice, on Christmas night, in a storm. Two froze on the march. Down the hill is a town full of Hessians who were told you were finished.',
        tip: 'Guns at the top of the two streets. Somebody has to be at the bridge before they wake up properly.',
        zone: [[-160, -170, 160, -60], [-160, -60, -104, 80]],
        start: { was: plan(hold()), ste: plan(hold()), fer: plan(hold()), mer: plan(hold()), sul: plan(hold(), -120, -90, 40, 0), glo: plan(hold(), -80, -130, 40, 0), ham: plan(hold(), 40, -110, 2), for: plan(hold(), 60, -110, 2) },
        best: { was: plan(advance(at(4)), 12, -66, 30), ste: plan(advance(start, [70, 0]), 66, -66, 40), fer: plan(advance(start, [90, 60], [40, 110]), 100, -64, 40), mer: plan(advance(), -54, -66, 40), sul: plan(charge(start, [-60, 70]), -108, 40, 30, 270), glo: plan(advance(start, [-40, 118]), -108, 74, 30, 270), ham: plan(hold(), 6, -62, 2), for: plan(hold(), -24, -62, 2) },
      },
    },
    {
      name: 'The Hessian garrison', short: 'Hessians', color: '#b08424', flag: 'hessian', music: 'trumpets',
      units: [
        theirs('ral', 'Regiment Rall', 'hessian', 110, 14, 56, 37, { leader: { name: 'Johann Rall', look: 'rall' }, note: 'There is an unread note in his pocket telling him about the attack.' }, hold(at(16), [18, 16])), theirs('los', 'Regiment Lossberg', 'hessianB', 110, 4, 88, 37, hold(at(20), [62, 30])), theirs('kny', 'Regiment Knyphausen', 'hessian', 110, -30, 92, 37, hold(at(30), [-34, 40])), theirs('jag', 'Pickets', 'hessian', 30, 2, -36, 15, hold(start), hold(at(6), [6, 20])), theirs('gun', 'Regimental guns', 'hessgun', 10, 14, 29, 2),
      ],
      play: {
        who: 'Colonel Johann Rall', goal: { kind: 'last', t: 185 }, time: 187,
        task: 'Hold out until help comes from Bordentown.',
        brief: 'You were playing cards until late. Now drums are beating, it is snowing sideways, and there is cannon fire coming down King Street from the top of the hill. The general you asked for earthworks said the rebels were country clowns. Your men are good, if you can get them out of the houses.',
        tip: 'The streets are lined up with their guns. The orchard and the bridge are not.',
        zone: [[-100, 0, 130, 124]],
        start: { ral: plan(hold(), 16, 10, 37), los: plan(hold(), -24, 10, 37), kny: plan(hold(), 16, 34, 37), jag: plan(hold(), 8, 20), gun: plan(hold()) },
        best: { ral: plan(hold(), 84, 62, 37), los: plan(hold(), 40, 100, 30), kny: plan(hold(), -30, 116, 30), jag: plan(hold(), 100, 80, 15), gun: plan(hold(), 60, 70, 2) },
      },
    },
  ],
  numbers: '2,400 Americans against 1,500 Hessians. Twenty-two Hessians were killed and nearly 900 captured. The Americans lost two men, both to the cold.',
  after: 'It was over in ninety minutes. The guns swept both streets, the regiments tried to form up in an orchard, and Rall was shot off his horse. They found the note when they undressed him. The prisoners were marched through Philadelphia so people could see that it was true. Men who had been about to leave signed up again.',
};

export const cowpens: Battle = {
  id: 'cowpens', name: 'Cowpens', date: '17 January 1781', day: [1, 17], year: 1781, place: 'Cowpens, South Carolina', era: 'American Revolution', men: 2,
  field: {
    size: 380, geo: [35.1365, -81.818, 150, 1.6], relief: 0.4, biome: 'prairie', sky: 'sunrise', hours: [7.1, 8.3], skies: [{ h: 7.1, sky: 'sunrise', k: 1.35 }, { h: 7.8, sky: 'sunrise' }], wind: 0.2, forest: 0.4, forestKind: ['bare', 'pine'], bushes: 2, rocks: 0.1,
    edits: [{ t: 'level', at: [0, 0], r: 200, k: 0.8 }, { t: 'ridge', pts: [[-140, -66], [0, -62], [140, -68]], w: 44, h: 4.5 }, { t: 'ridge', pts: [[-140, -140], [0, -136], [140, -142]], w: 44, h: 5 }],
    paint: [
      { t: 'road', pts: [[6, -190], [0, -60], [-6, 60], [4, 190]], w: 4 }, { t: 'trees', at: [[-60, -30], [40, -20], [80, -44], [-100, 20], [110, 30], [-30, 46], [60, 60], [-80, -90], [90, -100], [-140, -10], [140, -30], [24, 100], [-50, 110], [-20, -100]], kind: 'bare' }, { t: 'trees', at: [[-120, 60], [130, 80], [-150, -60], [150, 0]], kind: 'pine' }, { t: 'wood', poly: [[-190, 120], [190, 126], [190, 190], [-190, 190]], n: 40, kind: 'bare' }, { t: 'marsh', poly: [[120, -120], [180, -124], [186, -40], [130, -44]] },
    ],
  },
  sides: [
    {
      name: 'Morgan\'s army', short: 'Americans', color: '#2f5da8', flag: 'continental', music: 'yankee',
      units: [
        mine('rif', 'Georgia and Carolina riflemen', 'militia76', 70, 0, 0, 35), mine('spa', 'Militia of Spartanburg', 'militia76', 80, -34, -34, 40), mine('nin', 'Militia of Ninety Six', 'militia76', 80, 34, -34, 40, { note: 'Morgan has asked them for two good shots each. Then they may go.' }), mine('how', 'Howard\'s Continentals', 'continental', 120, 0, -64, 60, { leader: { name: 'Daniel Morgan', look: 'washington' }, note: 'He has 499 lash marks from the British army and shows them to people.' }), mine('vir', 'Virginia riflemen', 'militia76', 70, 54, -64, 35), mine('aug', 'Augusta riflemen', 'militia76', 60, -50, -64, 30), mine('was', 'Washington\'s dragoons', 'dragoon76', 60, 0, -124, 15, { leader: { name: 'William Washington', look: 'conti76', horse: 'h_officer' }, note: 'A cousin. He weighs two hundred pounds and likes to go first.' }),
      ],
      play: {
        who: 'Daniel Morgan', goal: { kind: 'rout', share: 0.75 }, time: 190,
        task: 'Destroy Tarleton\'s force.',
        brief: 'Tarleton is the most hated man in the Carolinas and he always attacks straight ahead. Most of your men are militia, and everybody knows militia runs away. You have a river at your back and you are fine with that. All night you have been walking from fire to fire, explaining the plan.',
        tip: 'If they are going to run anyway, make it part of the plan. Shoot, fall back, and let him run into the regulars.',
        zone: [[-130, -170, 130, 20]],
        start: { rif: plan(hold()), spa: plan(hold()), nin: plan(hold()), how: plan(hold()), vir: plan(hold()), aug: plan(hold()), was: plan(hold()) },
        best: { rif: plan(skirmish(), 0, 6, 35), spa: plan(skirmish(), -40, -20, 40), nin: plan(skirmish(), 40, -20, 40), how: plan(hold(), 0, -60, 60), vir: plan(hold(), 58, -62, 35), aug: plan(hold(), -54, -62, 30), was: plan(charge(once('how', 'fights'), [-100, -40], [-60, 20]), -70, -110, 12) },
      },
    },
    {
      name: 'Tarleton\'s force', short: 'British', color: '#b0342b', flag: 'britain', banners: { hig: 'foot:LXXI:#efebe0', ful: 'foot:VII:#24407e' }, music: 'grenadiers',
      units: [
        theirs('leg', 'British Legion infantry', 'greenleg76', 110, 0, 84, 55, { note: 'Americans too. Nobody hates them more.' }, advance(at(4))), theirs('ful', '7th Royal Fusiliers', 'british76', 90, 50, 84, 45, { note: 'New recruits, mostly.' }, advance(at(5))), theirs('lig', 'Light infantry', 'british76', 80, -48, 84, 40, advance(at(4))), theirs('hig', '71st Highlanders', 'fraser76', 120, 50, 120, 60, advance(at(34), [60, 0]), charge(at(70))), theirs('dr1', '17th Light Dragoons', 'ld17', 45, -90, 90, 12, charge(at(30))), theirs('dr2', 'Legion dragoons', 'legion76', 90, 0, 140, 23, { leader: { name: 'Banastre Tarleton', look: 'lightdrag76', horse: 'h_officer' }, note: 'Twenty-six, in a hurry, and has not let anyone eat breakfast.' }, charge(at(80))), theirs('gun', 'Two grasshoppers', 'brit18gun', 10, 84, 112, 2, { note: 'Small guns that jump when they fire.' }, hold(start)),
      ],
      play: {
        who: 'Lieutenant Colonel Banastre Tarleton', goal: { kind: 'rout', share: 0.65 }, time: 190,
        task: 'Break Morgan\'s army.',
        brief: 'You got everybody up at three and marched them through swamps for five hours. The rebels have finally stopped, with a river behind them. In front are some farmers with rifles. They always run when they see horses. Morgan has not even used the woods to cover his flanks.',
        tip: 'He has left the flanks open on purpose, or by mistake. Send the horse to find out, and keep the Highlanders in hand.',
        zone: [[-130, 50, 130, 170]],
        start: { leg: plan(hold()), ful: plan(hold()), lig: plan(hold()), hig: plan(hold()), dr1: plan(hold()), dr2: plan(hold()), gun: plan(hold()) },
        best: { leg: plan(advance(at(8)), 0, 62, 55), ful: plan(advance(at(8)), 48, 62, 45), lig: plan(advance(at(8)), -46, 62, 40), hig: plan(advance(at(40)), 20, 90, 60), dr1: plan(charge(at(24), [120, -20], [70, -90]), 120, 60, 10), dr2: plan(charge(at(24), [-120, -20], [-60, -90]), -118, 60, 14), gun: plan(hold(), 84, 108, 2) },
      },
    },
  ],
  numbers: 'About 1,900 Americans and 1,150 British and Loyalist soldiers. Tarleton lost 110 killed and more than 700 captured. Morgan lost 25 killed.',
  after: 'The militia fired its two volleys and jogged off. The British cheered and ran after them in a crowd, over the rise and into the Continentals. A misunderstood order made that line step back too, until it turned and fired from thirty paces. Dragoons came round one side, militia round the other, and it was over in less than an hour. Soldiers still study it.',
};

export const pyramids: Battle = {
  id: 'pyramids', name: 'The Pyramids', date: '21 July 1798', day: [7, 21], year: 1798, place: 'Embabeh, opposite Cairo', era: 'French Revolutionary Wars', men: 25,
  field: {
    size: 480, geo: [30.09, 31.19, 190, 6], relief: 0.1, biome: 'desert', sky: 'hot', hours: [14.7, 17], wind: 0.6, weather: 'dust', forest: 0.06, forestKind: ['palm'], bushes: 1.5, rocks: 0.4,
    edits: [{ t: 'level', at: [0, 0], r: 260, k: 0.95 }],
    paint: [
      { t: 'sea', edge: 'w', at: 200, wob: 6, wide: 170 }, { t: 'crop', poly: [[110, -200], [186, -200], [188, -30], [120, -36]], crop: 'reeds' }, { t: 'crop', poly: [[60, -180], [104, -184], [108, -60], [66, -56]], crop: 'scrub' }, { t: 'breastwork', pts: [[186, 60], [130, 54], [96, 66]].reverse() as [number, number][], style: 'earth', side: -1 }, ...houses('mud', [136, 90, 4, 7, 7, 3.2], [152, 96, -8, 7, 6, 3], [168, 88, 12, 7, 7, 3.6], [140, 108, 30, 7, 7, 3], [158, 114, 0, 8, 7, 3.4], [174, 108, 8, 7, 7, 3], [126, 122, -14, 7, 6, 3], [148, 130, 6, 7, 7, 3.2]), { t: 'house', at: [162, 134], w: 3.4, l: 3.4, h: 11, rot: 0, style: 'tower' }, { t: 'trees', at: [[120, -40], [128, 20], [116, 80], [180, 40], [176, 128], [130, 140], [100, 100], [188, -60], [112, -100], [150, 146], [96, 130]], kind: 'palm' }, { t: 'road', pts: [[90, -240], [86, -80], [94, 60], [110, 240]], w: 5 }, ...props('tentround', [20, 200], [44, 206], [-10, 210], [70, 196]), ...props('pyramid', [-820, 1180, 0], [-1010, 1230, 0], [-1150, 1200, 0]),
    ],
  },
  sides: [
    {
      name: 'The French Republic', short: 'French', color: '#2f55a8', flag: 'tricolore', music: 'marseillaise',
      units: [
        mine('des', 'Desaix\'s division', 'ligne', 160, -120, -40, 54), mine('rey', 'Reynier\'s division', 'ligne', 160, -70, -66, 54), mine('dug', 'Dugua\'s division', 'ligne', 170, -16, -90, 57, { leader: { name: 'General Bonaparte', look: 'napoleon' }, note: 'Twenty-eight. He has just told them that forty centuries are watching.' }), mine('via', 'Vial\'s division', 'ligne', 140, 40, -66, 47), mine('bon', 'Bon\'s division', 'ligne', 140, 86, -60, 47), mine('g1', 'Guns on the right', 'frgun', 20, -96, -24, 4), mine('g2', 'Guns on the left', 'frgun', 20, 20, -50, 4),
      ],
      play: {
        who: 'Napoleon Bonaparte', goal: { kind: 'take', zone: [144, 90, 32], t: 260 }, time: 262,
        task: 'Take the village of Embabeh.',
        brief: 'Your men have marched for two weeks through sand in wool uniforms, living on watermelon. Ahead are Cairo, the pyramids and six thousand horsemen in silk and gold, each carrying a carbine, four pistols and a sword that can take a head off. You have almost no cavalry of your own.',
        tip: 'A line has two ends and a back. A square has neither. Leave the village alone until the horsemen have worn themselves out.',
        zone: [[-170, -170, 120, -10]],
        start: { des: plan(hold()), rey: plan(hold()), dug: plan(hold()), via: plan(hold()), bon: plan(hold()), g1: plan(hold()), g2: plan(hold()) },
        best: { des: plan(shaped(hold(), 'square'), -120, -34, 40), rey: plan(shaped(hold(), 'square'), -66, -60, 40), dug: plan(shaped(hold(), 'square'), -10, -84, 44), via: plan(advance(at(104), [110, 40], [140, 86]), 44, -56, 47), bon: plan(advance(at(96), [130, 20], [150, 86]), 92, -44, 47), g1: plan(hold(), -94, -56, 3), g2: plan(hold(), 16, -64, 3) },
      },
    },
    {
      name: 'The Mamluk beys', short: 'Mamluks', color: '#a8322c', flag: 'egypt', music: 'saracen',
      units: [
        theirs('mur', 'Household of Murad Bey', 'sipahi', 120, -40, 100, 30, { leader: { name: 'Murad Bey', look: 'sipahi' }, note: 'He said he would cut the French open like pumpkins.' }, charge(at(14))), theirs('m1', 'Mamluks of Ibrahim Bey', 'sipahi', 110, -90, 90, 28, charge(at(6))), theirs('m2', 'Mamluks of Osman Bey', 'sipahi', 110, 10, 90, 28, charge(at(10))), theirs('m3', 'Mamluks of Ayyub Bey', 'sipahi', 110, -150, 90, 28, charge(at(4), [-170, -40], [-110, -110])), theirs('m4', 'Mamluks of Elfi Bey', 'sipahi', 110, 60, 110, 28, charge(at(40), [60, -20])),
        theirs('alb', 'Albanians', 'janissary', 100, 140, 74, 34, hold(start)), theirs('f1', 'Peasants of Giza', 'azab', 150, 120, 98, 38, { note: 'Handed a stick this morning.' }, hold(start)), theirs('gun', 'Old cannon', 'ottgun', 18, 146, 66, 3, hold(start)),
      ],
      play: {
        who: 'Murad Bey', goal: { kind: 'kill', unit: 'dug', flight: true }, time: 220,
        task: 'Break the division with Bonaparte in it.',
        brief: 'You were bought as a boy, trained for years, and you can cut a melon in half at full gallop. In front of you are foreigners on foot without a horse between them. Their little general is in the block in the middle. Ibrahim Bey is watching from the other side of the river, and taking notes.',
        tip: 'Do not charge every square. Spend everyone on one side of one of them, one wave after another.',
        zone: [[-190, 40, 90, 170]],
        start: { mur: plan(hold()), m1: plan(hold()), m2: plan(hold()), m3: plan(hold()), m4: plan(hold()), alb: plan(hold(), 60, 60), f1: plan(hold(), 40, 80), gun: plan(hold(), 69, 54) },
        best: { mur: plan(charge(at(34)), -16, 70, 18), m1: plan(charge(at(10)), -20, 50, 18), m2: plan(charge(at(18)), -14, 54, 18), m3: plan(charge(at(24), [-30, 0]), -44, 60, 18), m4: plan(charge(at(28), [0, 0]), 20, 60, 18), alb: plan(advance(), 0, 44, 34), f1: plan(charge(at(2)), -16, 46, 50), gun: plan(hold(), 30, 44, 3) },
      },
    },
  ],
  numbers: 'Around 20,000 French against 6,000 Mamluks and perhaps 15,000 infantry who mostly watched. The French lost 29 killed.',
  after: 'The horsemen charged straight through a storm of bullets, up to the bayonets, and died there one by one. Then they rode around looking for a way in. There was none. French soldiers fished bodies out of the Nile for days, because Mamluks carried their savings on them. Ten days later Nelson sank the French fleet, and Bonaparte\'s army was stuck in Egypt for three years.',
};

export const austerlitz: Battle = {
  id: 'austerlitz', name: 'Austerlitz', date: '2 December 1805', day: [12, 2], year: 1805, place: 'Pratzen Heights, Moravia', era: 'Napoleonic Wars', men: 40,
  field: {
    size: 480, geo: [49.128, 16.765, 120, 7], relief: 0.4, biome: 'autumn', earthy: true, sky: 'sunrise', hours: [8.2, 11], skies: [{ h: 8.2, sky: 'sunrise', haze: 5 }, { h: 9.4, sky: 'sunrise', haze: 1.5 }], wind: 0.2, haze: 1.7, forest: 0.15, forestKind: ['bare'], bushes: 1.5, rocks: 0.1,
    edits: [{ t: 'level', at: [0, -40], r: 230, k: 0.7 }, { t: 'hill', at: [10, 80], r: 150, rz: 110, h: 20, flat: 0.35 }],
    paint: [
      { t: 'river', pts: [[-240, -120], [-110, -128], [0, -122], [120, -130], [240, -120]], w: 6, d: 0.9, shallow: true }, { t: 'crop', poly: [[-190, -90], [-40, -94], [-36, -20], [-196, -16]], crop: 'plough' }, { t: 'crop', poly: [[20, -94], [170, -90], [174, -14], [26, -20]], crop: 'stubble' }, { t: 'crop', poly: [[-90, 50], [80, 46], [90, 120], [-96, 126]], crop: 'bare' }, { t: 'road', pts: [[-20, -240], [-14, -120], [4, 20], [20, 240]], w: 5 },
      ...houses('farm', [-40, -108, 10], [-60, -104, -20], [-20, -110, 4], [-78, -112, 60], [60, 170, 12], [80, 178, -14], [40, 182, 80], [100, 168, 6]), { t: 'house', at: [64, 192], w: 7, l: 14, h: 5, rot: 4, style: 'church' }, { t: 'trees', at: [[-90, -114], [-6, -116], [30, 172], [116, 178], [-150, 60], [160, 40]], kind: 'bare' },
    ],
  },
  sides: [
    {
      name: 'The French Empire', short: 'French', color: '#2f55a8', flag: 'tricolore', banners: { l14: 'aigle:AU 14e RÉGIMENT:DE LIGNE', l36: 'aigle:AU 36e RÉGIMENT:DE LIGNE', l43: 'aigle:AU 43e RÉGIMENT:DE LIGNE', l55: 'aigle:AU 55e RÉGIMENT:DE LIGNE', l4: 'aigle:AU 4e RÉGIMENT:DE LIGNE', l10: 'aigle:AU 10e RÉGIMENT:LÉGER', gua: 'aigle:À LA GARDE:IMPÉRIALE', cha: 'aigle:À LA GARDE:IMPÉRIALE' }, music: 'marseillaise',
      units: [
        mine('l10', '10th Light Infantry', 'voltigeur', 90, -64, -76, 45), mine('l14', '14th Line', 'ligne', 120, -40, -96, 40), mine('l36', '36th Line', 'ligne', 120, -84, -96, 40), mine('l43', '43rd Line', 'ligne', 120, 30, -84, 40), mine('l55', '55th Line', 'ligne', 120, 74, -84, 40), mine('l4', '4th Line', 'ligne', 120, 118, -88, 40, { note: 'They will lose their eagle before lunch and never hear the end of it.' }),
        mine('gua', 'Imperial Guard', 'oldguard', 110, 0, -160, 37, { leader: { name: 'Napoleon', look: 'napoleon' }, note: 'He was crowned exactly one year ago.' }), mine('cha', 'Chasseurs of the Guard', 'chasseur', 90, 50, -160, 23), mine('cui', 'Cuirassiers', 'cuirassier', 90, -60, -160, 23), mine('gun', 'Horse artillery', 'frgun', 20, 0, -66, 4),
      ],
      play: {
        who: 'Napoleon, Emperor of the French', goal: { kind: 'take', zone: [10, 80, 38], t: 240 }, time: 242,
        task: 'Take the Pratzen Heights.',
        brief: 'For days you have pretended to be weak. You asked for peace talks. You even left the heights in front of you empty. The Tsar has taken the bait, and two of his columns are marching off the hill to attack your right wing. Soult\'s corps is standing in the fog at the bottom. How long to reach the top? Twenty minutes, he says.',
        tip: 'Go up fast while they are still leaving. The Russian Guard will come to take it back, so keep something fresh.',
        zone: [[-170, -200, 170, -50]],
        start: { l10: plan(hold()), l14: plan(hold()), l36: plan(hold()), l43: plan(hold()), l55: plan(hold()), l4: plan(hold()), gua: plan(hold()), cha: plan(hold()), cui: plan(hold()), gun: plan(hold()) },
        best: { l10: plan(advance(), -40, -58, 45), l14: plan(advance(), -10, -58, 40), l36: plan(advance(), -60, -64, 40), l43: plan(advance(), 26, -58, 40), l55: plan(advance(), 60, -60, 40), l4: plan(advance(at(4)), 94, -64, 40), gua: plan(advance(at(50), [10, 50]), 10, -110, 37), cha: plan(charge(at(90), [60, 80]), 60, -110, 23), cui: plan(charge(at(70), [-50, 70]), -60, -110, 23), gun: plan(advance(at(20), [0, 10]), 0, -52, 3) },
      },
    },
    {
      name: 'Russia and Austria', short: 'Allies', color: '#3a6a4a', flag: 'russia', banners: { kol: 'austria' }, music: 'austria',
      units: [
        theirs('mil', 'Miloradovich\'s column', 'russian', 130, 30, 66, 44, { leader: { name: 'General Kutuzov', look: 'kutuzov' }, note: 'He was against all of this, and slept through the planning meeting.' }), theirs('mi2', 'Novgorod regiment', 'russian', 120, -10, 76, 40, advance(near(60))), theirs('kol', 'Kollowrat\'s Austrians', 'austrian05', 130, 70, 86, 44, advance(near(60))), theirs('kam', 'Kamensky\'s brigade', 'russian', 130, -70, 100, 44, advance(at(20), [-30, 70])), theirs('lan', 'Langeron\'s column', 'russian', 130, -130, 60, 44, { note: 'Marching away, because the plan says so.' }, advance(start, [-170, 0]), advance(at(46), [-80, 40])),
        theirs('grd', 'Russian Guard', 'russguard', 130, 40, 170, 44, { note: 'The tallest men in Russia.' }, advance(at(60), [20, 90])), theirs('cav', 'Guard cavalry of Constantine', 'russcav', 100, 90, 180, 25, charge(at(86))), theirs('egun', 'Russian guns', 'rusgun', 24, 16, 52, 4),
      ],
      play: {
        who: 'Mikhail Kutuzov', goal: { kind: 'hold', zone: [10, 80, 38], t: 235 }, time: 237,
        task: 'Hold the Pratzen Heights.',
        brief: 'The Tsar is twenty-seven and would like to win a battle in person. His friends have a plan in which everybody walks off the best hill in Moravia. You told them you would rather not. They told you it is a lovely morning. There is fog at the bottom of the slope, and it is making a noise.',
        tip: 'Turn them round. The hill is worth more than anything they have been sent to fetch.',
        zone: [[-180, 30, 160, 200]],
        start: { mil: plan(hold(), -120, 60, 44), mi2: plan(hold(), -160, 60, 40), kol: plan(hold(), 130, 60, 44), kam: plan(hold(), -140, 100, 44), lan: plan(hold(), -130, 40, 44), grd: plan(hold()), cav: plan(hold()), egun: plan(hold(), 120, 90, 4) },
        best: { mil: plan(hold(), 30, 50, 44), mi2: plan(hold(), -12, 50, 44), kol: plan(hold(), 72, 56, 44), kam: plan(hold(), -54, 56, 44), lan: plan(hold(), -10, 74, 44), grd: plan(advance(once('mil', 'breaks')), 30, 84, 44), cav: plan(charge(near(50)), 90, 90, 25), egun: plan(hold(), 10, 40, 4) },
      },
    },
  ],
  numbers: '68,000 French against 85,000 Russians and Austrians. The allies lost 27,000 men and 180 guns. The French lost about 9,000.',
  after: 'The sun came through just as Soult\'s men walked out of the fog, already halfway up. By eleven the allied army was in two pieces. The Russian Guard counterattacked and was thrown back by Napoleon\'s own, and the columns below were trapped against frozen ponds. Austria made peace within the month. The Holy Roman Empire, a thousand years old, was dissolved the next summer.',
};

export const neworleans: Battle = {
  id: 'neworleans', name: 'New Orleans', date: '8 January 1815', day: [1, 8], year: 1815, place: 'Chalmette, Louisiana', era: 'War of 1812', men: 6,
  field: {
    size: 420, geo: [29.9425, -89.9905, 120, 3], relief: 0.05, biome: 'meadow', sky: 'fog', hours: [7, 8.5], skies: [{ h: 7, sky: 'fog', haze: 7 }, { h: 8.4, sky: 'fog', haze: 3.4 }], haze: 7, wind: 0.2, forest: 0.5, forestKind: ['bare', 'oak'], bushes: 2, rocks: 0,
    edits: [{ t: 'level', at: [0, 0], r: 260, k: 1 }],
    paint: [
      { t: 'sea', edge: 'e', at: 172, wob: 4, wide: 260 }, { t: 'river', pts: [[-172, -42], [-40, -44], [124, -42]], w: 4.4, d: 1.3, shallow: true }, { t: 'breastwork', pts: [[-166, -51], [-40, -53], [124, -51]], style: 'cotton' }, { t: 'crop', poly: [[-140, 20], [100, 16], [104, 110], [-144, 116]], crop: 'stubble' }, { t: 'mud', poly: [[-150, -36], [110, -38], [112, -6], [-152, -2]] },
      { t: 'marsh', poly: [[122, -210], [210, -210], [210, 210], [126, 210], [118, 60], [124, -60]] }, { t: 'wood', poly: [[128, -210], [210, -210], [210, 210], [132, 210], [126, 60], [130, -60]], n: 44, kind: 'bare' }, { t: 'road', pts: [[-150, -210], [-146, -60], [-150, 80], [-146, 210]], w: 5 }, ...houses('mission', [-110, -140, 6, 12, 14, 5]), ...houses('cabin', [-60, -160, 0, 5, 7, 2.4], [-44, -160, 0, 5, 7, 2.4], [-28, -160, 0, 5, 7, 2.4]), { t: 'trees', at: [[-120, -120], [-90, -124], [-130, -156], [-80, -170], [-100, 170]], kind: 'oak' }, ...props('tent', [20, -130], [40, -134], [60, -130], [80, -136], [0, -134]), ...props('barrels', [-30, -64], [70, -64]),
    ],
  },
  sides: [
    {
      name: 'The United States', short: 'Americans', color: '#2f5da8', flag: 'usa1815', music: 'yankee',
      units: [
        mine('car', 'Carroll\'s Tennesseans', 'tennessee', 120, 40, -58, 40), mine('cof', 'Coffee\'s riflemen', 'tennessee', 90, 100, -58, 36, { note: 'Standing in a swamp up to the waist.' }), mine('ken', 'Kentucky militia', 'tennessee', 90, 50, -84, 36, { note: 'One in three has brought a gun.' }), mine('i7', '7th Infantry', 'usreg12', 90, -100, -58, 36), mine('i44', '44th Infantry', 'usreg12', 90, -20, -58, 36, { leader: { name: 'Andrew Jackson', look: 'jackson' }, note: 'He has dysentery and two bullets in him from duels.' }), mine('fre', 'Free Men of Color', 'usreg12', 80, -60, -58, 32, { note: 'Two battalions from the city, many of them refugees from Haiti.' }), mine('vol', 'New Orleans volunteers', 'usreg12', 80, -136, -58, 30), mine('pir', 'Lafitte\'s pirates', 'baratgun', 12, -80, -56, 2, { note: 'They brought their own cannon.' }), mine('bat', 'Humphrey\'s battery', 'usgun12', 12, 10, -56, 2),
      ],
      play: {
        who: 'General Andrew Jackson', goal: { kind: 'hold', zone: [30, -60, 42], t: 200 }, time: 202,
        task: 'Keep them on the other side of the wall.',
        brief: 'The peace treaty was signed two weeks ago in Belgium. Nobody here knows. You have a mile of mud wall between the Mississippi and a cypress swamp, and behind it frontiersmen, regulars, Choctaws, Creole gentlemen, free Black battalions and a crew of pirates. The men who beat Napoleon are coming across the stubble.',
        tip: 'They have to cross half a mile of nothing. Put the rifles where the column is heading, near the swamp.',
        zone: [[-166, -170, 122, -48]],
        start: { car: plan(hold(), -120, -80, 40), cof: plan(hold(), -80, -80, 36), ken: plan(hold(), -40, -80, 36), i7: plan(hold(), -2, -90, 36), i44: plan(hold(), 30, -90, 36), fre: plan(hold(), 60, -90, 32), vol: plan(hold(), 96, -90, 30), pir: plan(hold(), -140, -70, 2), bat: plan(hold(), -110, -70, 2) },
        best: { car: plan(hold(), 44, -56, 44), cof: plan(hold(), 96, -56, 40), ken: plan(hold(), 60, -64, 40), i7: plan(hold(), -120, -56, 36), i44: plan(hold(), -4, -56, 40), fre: plan(hold(), -46, -56, 32), vol: plan(hold(), 20, -70, 30), pir: plan(hold(), 18, -56, 2), bat: plan(hold(), 72, -56, 2) },
      },
    },
    {
      name: 'The British army', short: 'British', color: '#b0342b', flag: 'britain1801', banners: { r93: 'foot:XCIII:#e3c04a:1', r44: 'foot:XLIV:#e3c04a:1', r21: 'foot:XXI:#24407e:1', r7: 'foot:VII:#24407e:1', r43: 'foot:XLIII:#efebe0:1' }, music: 'grenadiers',
      units: [
        theirs('r44', '44th Foot', 'british', 120, 90, 96, 40, { note: 'They were told to bring the ladders. They have not brought the ladders.' }, charge(at(4), [84, -30])), theirs('r21', '21st Fusiliers', 'british', 120, 60, 110, 40, charge(at(8), [60, -30])), theirs('r4', '4th Foot', 'british', 120, 90, 136, 40, { leader: { name: 'Edward Pakenham', look: 'pakenham' }, note: 'Wellington\'s brother-in-law.' }, charge(at(20), [80, -30])), theirs('kea', 'Light companies', 'british', 90, -130, 90, 36, charge(at(2), [-140, -30])), theirs('r93', '93rd Highlanders', 'highland93', 130, -60, 110, 43, { note: 'They will cross the whole field sideways, under fire, at a walk.' }, advance(at(14), [40, 10], [60, -30])), theirs('r7', '7th Fusiliers', 'british', 120, 10, 160, 40, charge(at(60), [30, -30])), theirs('r43', '43rd Light Infantry', 'british', 110, -30, 160, 37, charge(at(76), [0, -30])), theirs('gun', 'Royal Artillery', 'britgun', 20, 0, 76, 4),
      ],
      play: {
        who: 'Major General Sir Edward Pakenham', goal: { kind: 'take', zone: [30, -60, 42], t: 220 }, time: 222,
        task: 'Get over the wall.',
        brief: 'You arrived on Christmas Day to find your army stuck in a corridor between a river and a swamp. Everything depended on attacking in the dark across both banks, and now it is light and the boats are late. The fog is still down. It will not last.',
        tip: 'Use the fog. Go at one place, deep, at the run, and do not stop at the ditch to shoot.',
        zone: [[-160, 40, 116, 190]],
        start: { r44: plan(hold()), r21: plan(hold()), r4: plan(hold()), kea: plan(hold()), r93: plan(hold()), r7: plan(hold()), r43: plan(hold()), gun: plan(hold()) },
        best: { r44: plan(charge(), 60, 50, 24), r21: plan(charge(), 34, 50, 24), r4: plan(charge(at(3)), 84, 50, 24), kea: plan(charge(at(2)), -20, 50, 30), r93: plan(charge(), 8, 50, 26), r7: plan(charge(at(8)), 46, 74, 24), r43: plan(charge(at(8)), 20, 74, 24), gun: plan(hold(), -40, 44, 3) },
      },
    },
  ],
  numbers: 'About 5,300 Americans on this bank against 8,000 British. The British lost 2,000 men in half an hour. The Americans lost 13 killed.',
  after: 'The fog lifted as the columns came into range. Pakenham was hit three times trying to turn his men back towards the wall, and died under an oak. A major who reached the top asked for the surrender of two American officers, looked round, and saw that nobody had followed him. The battle changed nothing on paper. It made Jackson president.',
};

export const waterloo: Battle = {
  id: 'waterloo', name: 'Waterloo', date: '18 June 1815', day: [6, 18], year: 1815, place: 'Mont-Saint-Jean, Belgium', era: 'Napoleonic Wars', men: 55,
  field: {
    size: 500, geo: [50.6785, 4.412, 195, 5.5], relief: 0.35, biome: 'green', sky: 'broken', hours: [16, 20.1], skies: [{ h: 16, sky: 'broken' }, { h: 18, sky: 'broken' }, { h: 19.3, sky: 'gold' }, { h: 20.1, sky: 'dusk', k: 1 }], wind: 0.5, forest: 0.25, forestKind: ['beech', 'oak'], bushes: 2, rocks: 0,
    edits: [{ t: 'level', at: [0, 10], r: 250, k: 0.8 }, { t: 'ridge', pts: [[-220, -76], [-60, -70], [60, -68], [220, -78]], w: 56, h: 8 }, { t: 'ridge', pts: [[-220, 122], [0, 116], [220, 124]], w: 60, h: 7 }],
    paint: [
      { t: 'road', pts: [[16, -250], [12, -80], [8, 40], [0, 250]], w: 6 }, { t: 'road', pts: [[-250, -86], [-90, -78], [80, -76], [250, -86]], w: 4 }, { t: 'crop', poly: [[-90, -40], [-10, -44], [-14, 60], [-96, 66]], crop: 'wheat' }, { t: 'crop', poly: [[40, -40], [150, -44], [156, 60], [44, 66]], crop: 'wheat' }, { t: 'crop', poly: [[-60, 90], [-10, 86], [-12, 150], [-66, 154]], crop: 'stubble' }, { t: 'crop', poly: [[30, 90], [170, 94], [176, 160], [34, 156]], crop: 'plough' }, { t: 'mud', poly: [[-60, 30], [30, 26], [60, 60], [-50, 70]] },
      // hougoumont, la haye sainte and papelotte
      ...houses('stone', [-134, -6, 4, 7, 14, 5], [-122, 6, 92, 7, 12, 4], [-146, 4, 90, 7, 10, 4]), { t: 'wall', pts: [[-116, -14], [-116, 16], [-152, 18]].reverse() as [number, number][], style: 'brick' }, { t: 'wall', pts: [[-116, 16], [-82, 14], [-80, -14]].reverse() as [number, number][], style: 'brick' }, { t: 'wood', poly: [[-160, 26], [-100, 24], [-96, 62], [-164, 66]], n: 70, kind: 'oak' }, ...houses('stone', [28, -14, 0, 7, 14, 5], [38, -4, 90, 6, 10, 4]), { t: 'wall', pts: [[20, 4], [46, 6]].reverse() as [number, number][] }, ...houses('farm', [170, -20, 10, 7, 12, 4], [184, -8, 80, 6, 10, 3]),
      { t: 'hedge', pts: [[36, -62], [90, -60], [150, -64]] }, { t: 'trees', at: [[24, -72], [-100, -20], [160, -34]], kind: 'beech' }, { t: 'wood', poly: [[-250, -250], [250, -250], [250, -200], [-250, -196]], n: 34, kind: 'beech' },
    ],
  },
  sides: [
    {
      name: 'Wellington\'s army', short: 'Allies', color: '#b0342b', flag: 'britain1801', banners: { gua: 'guards', hal: 'foot:XXX:#e3c04a:1', pic: 'foot:XXVIII:#e3c04a:1', hig: 'foot:XCII:#e3c04a:1', kgl: 'foot:KGL:#24407e:1', dut: 'netherlands', pr1: 'prussia', pr2: 'prussia' }, music: 'grenadiers',
      units: [
        mine('gua', 'Foot Guards', 'britguard', 110, -110, -30, 55, { note: 'Told to hold a farm called Hougoumont. They closed the gate on the French by hand.' }), mine('kgl', 'King\'s German Legion', 'kgl', 60, 20, -20, 30, { note: 'In a farm in the middle, with sixty bullets each and no more coming.' }), mine('hal', 'Halkett\'s brigade', 'british', 110, -64, -66, 55), mine('kie', 'Kielmansegge\'s Hanoverians', 'british', 110, -16, -66, 55, { leader: { name: 'Wellington', look: 'wellington' }, note: 'Blue coat, no feathers. He says it will be hard pounding.' }), mine('pic', 'Picton\'s division', 'british', 110, 60, -66, 55, { note: 'Their general lost his luggage and is fighting in a top hat.' }), mine('hig', 'Highland brigade', 'highland15', 110, 112, -66, 55), mine('dut', 'Dutch and Belgians', 'dutch15', 100, 20, -100, 50),
        mine('gre', 'Union Brigade', 'scotsgrey', 100, 80, -110, 25), mine('hvy', 'Household and light cavalry', 'lightdrag', 90, -30, -116, 23), mine('gun', 'Royal Artillery', 'britgun', 25, -30, -58, 5),
        mine('pr1', 'Prussians of Zieten', 'prussian15', 120, 236, -40, 40, { face: 270, arrive: 150, fixed: true, note: 'They are coming. Blücher is 72 and fell off his horse two days ago, and they are coming.' }, ), mine('pr2', 'Prussians of Bülow', 'prussian15', 130, 236, 60, 44, { face: 270, arrive: 165, fixed: true }),
      ],
      play: {
        who: 'Arthur Wellesley, Duke of Wellington', goal: { kind: 'hold', zone: [0, -70, 46], t: 235 }, time: 237,
        task: 'Hold the ridge until the Prussians win it for you.',
        brief: 'It rained all night and the French are waiting for the ground to dry. A third of your army speaks English. You have a low ridge with a sunken road, two farms in front of it, and a promise from an old Prussian that he will be here by afternoon. Napoleon has more guns, and has never fought you before.',
        tip: 'Keep the men behind the crest, where round shot flies over. When the cavalry comes, lines die and squares live.',
        zone: [[-180, -190, 200, 0]],
        start: { gua: plan(hold(), -130, -20, 55), kgl: plan(hold(), 28, -8, 30), hal: plan(hold(), -140, -64, 55), kie: plan(hold(), -84, -60, 55), pic: plan(hold(), -120, -100, 55), hig: plan(hold(), 120, -40, 55), dut: plan(hold(), 10, -40, 50), gre: plan(hold(), -150, -140), hvy: plan(hold(), -100, -140), gun: plan(hold(), -60, -30, 4) },
        best: { gua: plan(hold(), -98, -4, 40), kgl: plan(hold(), 30, 0, 26), hal: plan(shaped(hold(), 'square'), -60, -80, 36), kie: plan(shaped(hold(), 'square'), -16, -82, 36), pic: plan(hold(), 60, -70, 55), hig: plan(hold(), 110, -72, 55), dut: plan(shaped(hold(), 'square'), 24, -92, 34), gre: plan(charge(once('pic', 'fights')), 80, -104, 25), hvy: plan(charge(near(40)), -36, -112, 23), gun: plan(hold(), -16, -62, 4) },
      },
    },
    {
      name: 'Napoleon\'s army', short: 'French', color: '#2f55a8', flag: 'france1815', music: 'marseillaise',
      units: [
        theirs('rei', 'Jérôme\'s division', 'ligne', 130, -130, 110, 44, { note: 'He is the Emperor\'s little brother and has been told to make a noise, not take the farm.' }, advance(at(4), [-126, 40])), theirs('foy', 'Foy\'s division', 'ligne', 120, -80, 118, 40, advance(at(20), [-80, 40])), theirs('er1', 'Donzelot\'s division', 'ligne', 130, 44, 100, 33, advance(at(30))), theirs('er2', 'Marcognet\'s division', 'ligne', 130, 88, 100, 33, advance(at(32))), theirs('er3', 'Durutte\'s division', 'ligne', 120, 132, 104, 30, advance(at(34))),
        theirs('cu1', 'Milhaud\'s cuirassiers', 'cuirassier', 110, 10, 140, 28, charge(at(86))), theirs('cu2', 'Kellermann\'s cuirassiers', 'cuirassier', 100, -50, 150, 25, charge(at(94))), theirs('lan', 'Red Lancers', 'lancer', 90, 110, 146, 23, charge(at(60))), theirs('old', 'Imperial Guard', 'oldguard', 130, 0, 180, 44, { leader: { name: 'Napoleon', look: 'napoleon' }, note: 'He is ill, and has had breakfast on silver plates.' }, advance(at(140))), theirs('gb', 'The Grand Battery', 'frgrand', 36, 50, 80, 6),
      ],
      play: {
        who: 'Napoleon Bonaparte', goal: { kind: 'rout', share: 0.6 }, time: 240,
        task: 'Break Wellington before the Prussians matter.',
        brief: 'A hundred days ago you landed from Elba with a thousand men. Now you have an army again and one afternoon to use it. The mud stops your cannonballs bouncing and you have lost the morning waiting. There is a dark line on the horizon to the right. You have told everyone it is Marshal Grouchy. It is not.',
        tip: 'Guns, then infantry, then horse, close together. On that day each of them went in alone.',
        zone: [[-190, 60, 190, 200]],
        start: { rei: plan(hold()), foy: plan(hold()), er1: plan(hold()), er2: plan(hold()), er3: plan(hold()), cu1: plan(hold()), cu2: plan(hold()), lan: plan(hold()), old: plan(hold()), gb: plan(hold()) },
        best: { rei: plan(advance(at(20)), -70, 80, 44), foy: plan(advance(at(20)), -30, 80, 40), er1: plan(advance(at(20)), 20, 80, 33), er2: plan(advance(at(20)), 60, 80, 33), er3: plan(advance(at(20)), 100, 80, 30), cu1: plan(charge(at(74)), 0, 110, 28), cu2: plan(charge(at(74)), -50, 110, 25), lan: plan(charge(at(74)), 100, 110, 23), old: plan(advance(at(56)), 10, 100, 44), gb: plan(hold(), 30, 64, 6) },
      },
    },
  ],
  numbers: '68,000 under Wellington, 73,000 French, and 50,000 Prussians by evening. Some 45,000 men were killed or wounded in an area of three square miles.',
  after: 'The French went at the farm all day, at the ridge with infantry at two, and with ten thousand horsemen at four. The squares held. At seven the Guard walked up the slope and, for the first time ever, walked back down. By then the Prussians were behind the French right. "The nearest run thing you ever saw in your life," said Wellington. Napoleon died on an island six years later.',
};

export const chacabuco: Battle = {
  id: 'chacabuco', name: 'Chacabuco', date: '12 February 1817', day: [2, 12], year: 1817, place: 'North of Santiago, Chile', era: 'Spanish American wars of independence', men: 5,
  field: {
    size: 460, geo: [-32.995, -70.69, 185, 3.5], relief: 0.4, biome: 'mexico', sky: 'summer', hours: [9.5, 11.5], wind: 0.4, forest: 0.1, forestKind: ['acacia', 'cypress'], bushes: 9, rocks: 3,
    edits: [{ t: 'level', at: [0, 0], r: 240, k: 0.8 }, { t: 'hill', at: [-104, 112], r: 58, h: 19, flat: 0.15 }, { t: 'hill', at: [112, 104], r: 60, h: 23, flat: 0.15 }, { t: 'ridge', pts: [[-60, 92], [0, 82], [70, 90]], w: 34, h: 5 }, { t: 'hill', at: [-200, -90], r: 74, h: 30, flat: 0.1 }, { t: 'hill', at: [196, -80], r: 80, h: 32, flat: 0.1 }, { t: 'tilt', dir: 180, from: 60, to: 210, h: 16 }],
    paint: [
      { t: 'road', pts: [[30, -230], [16, -140], [-6, -40], [8, 60], [0, 230]], w: 4.5 }, { t: 'river', pts: [[-230, 20], [-110, 34], [-20, 26], [90, 40], [230, 30]], w: 3, d: 0.7, shallow: true }, { t: 'rough', poly: [[-130, -30], [-40, -36], [-34, 16], [-124, 20]] }, { t: 'crop', poly: [[-40, 160], [50, 164], [46, 212], [-44, 208]], crop: 'wheat' },
      ...houses('mission', [10, 146, 90, 8, 24, 4.4], [-18, 158, 0, 7, 14, 4]), { t: 'wall', pts: [[34, 136], [-30, 134]], style: 'mud' }, { t: 'trees', at: [[40, 150], [46, 164], [-40, 150], [-46, 166], [-30, 172]], kind: 'poplar' }, ...props('cart', [24, 158, 40]), ...props('well', [-4, 162]), ...props('barrels', [-24, 142]),
    ],
  },
  sides: [
    {
      name: 'The Army of the Andes', short: 'Patriots', color: '#3f8fc0', flag: 'andes', music: 'andes',
      units: [
        mine('b7', '7th Battalion', 'andes', 116, -34, -60, 40, { note: 'Freed slaves from Mendoza and San Juan. Their owners were paid, and they were promised that the freedom would last.' }), mine('b8', '8th Battalion', 'andes', 116, 34, -60, 40, { leader: { name: 'Bernardo O\'Higgins', look: 'sanmartin' }, note: 'Also freed slaves. O\'Higgins is the son of an Irishman who became viceroy of Peru.' }), mine('gr1', 'Grenadiers of Zapiola', 'andesgren', 66, 0, -96, 22, { leader: { name: 'José de San Martín', look: 'sanmartin', horse: 'h_officer' }, note: 'He built this army for three years to do this one thing. He is so ill that he rides holding on to the saddle.' }), mine('gun', 'Mountain guns', 'andesgun', 10, 0, -52, 2, { note: 'Carried over the mountains slung from poles.' }),
        mine('b1', '1st Light Battalion', 'andes', 110, -214, 62, 22, { face: 90, arrive: 80, fixed: true, leader: { name: 'Miguel Estanislao Soler', look: 'sanmartin' }, note: 'Soler\'s division took the longer road round.', ai: [advance(start)] }), mine('b11', '11th Battalion', 'andes', 116, -214, 100, 22, { face: 90, arrive: 88, fixed: true, ai: [advance(start)] }), mine('gr2', 'Necochea\'s grenadiers', 'andesgren', 44, -214, 136, 15, { face: 90, arrive: 84, fixed: true, ai: [charge(start)] }),
      ],
      play: {
        who: 'General José de San Martín', goal: { kind: 'rout', share: 0.75 }, time: 220,
        task: 'Break the royalist army before it can fall back on Santiago.',
        brief: 'You have brought 4,000 men over the Andes by passes more than four kilometres up, in three weeks, with cattle, cannon and onions against the thin air. Half the mules and most of the horses died. Below you is the road to Santiago with a royalist army across it. Soler is taking half the men round by the west. O\'Higgins has the other half here in front, and orders to wait for him.',
        tip: 'Soler comes in on your right after about a minute and a half. If the men in front attack before that, they will be outnumbered and uphill.',
        zone: [[-150, -150, 150, -28]],
        start: { b7: plan(charge()), b8: plan(charge()), gr1: plan(charge()), gun: plan(hold(), 0, -130, 2) },
        best: { b7: plan(advance(at(72)), -40, -34, 40), b8: plan(advance(at(72)), 30, -34, 40), gr1: plan(charge(at(98), [60, 10]), 84, -50, 22), gun: plan(hold(), -4, -30, 2) },
      },
    },
    {
      name: 'The royalist army', short: 'Royalists', color: '#b5892e', flag: 'spain', music: 'realista',
      units: [
        theirs('tal', 'Talavera Regiment', 'royalist', 110, 24, 76, 38, { leader: { name: 'Rafael Maroto', look: 'maroto' }, note: 'Veterans from Spain, and hated here. Maroto took command yesterday.' }), theirs('chi', 'Chiloé Battalion', 'royalist', 104, -44, 80, 36, { note: 'Islanders from the far south of Chile, loyal to the king to the end.' }), theirs('val', 'Valdivia Battalion', 'royalist', 84, 72, 92, 30), theirs('com', 'Light companies', 'royalist', 40, -100, 106, 20, { note: 'On the hill that covers the left.' }),
        theirs('car', 'Carabineers of Abascal', 'royalcav', 56, 10, 116, 20, {}, charge(once('tal', 'fights'))), theirs('egun', 'Two guns', 'royalgun', 10, -8, 72, 2),
      ],
      play: {
        who: 'Brigadier Rafael Maroto', goal: { kind: 'hold', zone: [6, 86, 30], t: 210 }, time: 212,
        task: 'Hold the road to Santiago.',
        brief: 'They told you nobody could bring an army over those mountains, and that the real attack would come in the south. So the king\'s soldiers are spread over four hundred miles of Chile, and you have been given fifteen hundred of them and one night to find a place to stand. Reinforcements are on the way. They will be here tomorrow.',
        tip: 'The first attack comes from the front and you can beat it. The dangerous one comes down on your left a little later. Keep something back for it.',
        zone: [[-130, 56, 130, 150]],
        start: { tal: plan(advance()), chi: plan(advance()), val: plan(advance()), com: plan(advance()), car: plan(charge()), egun: plan(hold()) },
        best: { tal: plan(hold(), 20, 74, 38), chi: plan(hold(), -46, 78, 36), val: plan(hold(at(86), [-60, 104]), 10, 100, 20), com: plan(hold(), -92, 100, 20, 250), car: plan(charge(once('b1', 'fights')), 50, 104, 20), egun: plan(hold(), -8, 70, 2) },
      },
    },
  ],
  numbers: 'About 3,600 patriots in two columns against 1,500 to 2,000 royalists. Five hundred royalists were killed and 600 captured. The patriots counted 12 dead on the day, and another 120 who died of their wounds.',
  after: 'O\'Higgins did not wait. He attacked uphill, was thrown back, and attacked again with his sword in his hand, and at that moment Soler came over the western ridge. The royalists formed a square round the farm and were cut down in it. San Martín walked into Santiago two days later and was offered the government. He said no, and it went to O\'Higgins. The freed men of the 7th and 8th marched on to Peru. Of the 2,500 Black soldiers who started over the mountains with him, 143 are said to have come home.',
};

export const alamo: Battle = {
  id: 'alamo', name: 'The Alamo', date: '6 March 1836', day: [3, 6], year: 1836, place: 'San Antonio de Béxar, Texas', era: 'Texas Revolution', men: 1,
  field: {
    size: 340, geo: [29.4258, -98.4861, 0, 1], relief: 0.1, biome: 'prairie', sky: 'dawn', hours: [5.3, 6.75], skies: [{ h: 5.3, sky: 'moon', k: 1.7, moon: [255, 28] }, { h: 5.75, sky: 'moon', k: 1.9, low: 0.3, moon: [258, 24] }, { h: 6.25, sky: 'dawn', k: 0.5 }, { h: 6.75, sky: 'dawn' }], wind: 0.25, forest: 0.12, forestKind: ['poplar', 'oak'], bushes: 4, rocks: 0.5,
    edits: [{ t: 'level', at: [0, 0], r: 200, k: 0.95 }],
    paint: [
      // north, west and south walls, the log palisade, then the yard behind the long barracks
      { t: 'wall', pts: [[-26, 46], [26, 46]], style: 'mud' }, { t: 'wall', pts: [[26, 46], [27, -4], [26, -75]], style: 'mud' }, { t: 'wall', pts: [[26, -75], [21, -75]], style: 'mud' }, { t: 'wall', pts: [[-26, 17], [-26, 46]], style: 'mud' }, { t: 'breastwork', pts: [[-15, -74], [-34, -67]] },
      { t: 'wall', pts: [[-54, 14], [-32, 14]], style: 'mud' }, { t: 'wall', pts: [[-54, -46], [-54, 14]], style: 'mud' }, { t: 'wall', pts: [[-26, -48], [-26, -34]], style: 'mud' },
      ...houses('adobe', [-29, -10, 90, 44, 6.5, 4.2], [2, -75, 0, 32, 6, 3.4], [23, 22, 90, 16, 5, 3], [23, -32, 90, 14, 5, 3]), ...houses('alamo', [-46, -58, 90, 19, 24, 7.2]),
      { t: 'river', pts: [[-66, -170], [-68, -60], [-64, 30], [-72, 170]], w: 2.6, d: 0.8, shallow: true }, { t: 'river', pts: [[122, -170], [132, -70], [118, 20], [130, 170]], w: 9, d: 1.1, shallow: true }, { t: 'road', pts: [[8, -170], [16, -120], [20, -80], [10, -60], [2, 0]], w: 4.5 }, { t: 'road', pts: [[170, -40], [126, -44], [60, -70], [26, -84]], w: 4 }, { t: 'rough', poly: [[-20, -66], [20, -66], [18, 40], [-20, 40]] }, { t: 'rough', poly: [[-60, 56], [60, 58], [50, 96], [-50, 92]] },
      ...houses('adobe', [150, -40, 86, 14, 6, 3.4], [152, -16, 92, 10, 6, 3.2], [146, 10, 80, 12, 6, 3.4], [154, -66, 95, 12, 6, 3.6], [148, 36, 100, 9, 5, 3]), { t: 'breastwork', pts: [[26, 140], [-22, 142]], style: 'earth' }, ...props('campfire', [-120, 96], [-110, -90], [60, 158], [90, -140], [140, 76]), ...props('tent', [-132, 104, 20], [-126, 90, 60], [-120, -96, 10], [-128, -84, 80], [70, 162, 0], [52, 164, 30]),
      { t: 'trees', at: [[-76, -120], [-74, 60], [-80, 112], [116, 60], [140, 110], [110, -120], [136, -100]], kind: 'poplar' }, ...props('well', [-4, 14]), ...props('cart', [12, -20, 30], [-14, 30, 80]), ...props('barrels', [18, -60], [-20, -44]), ...props('haycart', [-44, -14, 60]), ...props('crates', [-18, 38]), ...props('grave', [-58, -76, 0], [-60, -80, 8], [-56, -82, -6]),
    ],
  },
  sides: [
    {
      name: 'The garrison', short: 'Texans', color: '#4a7fb0', flag: 'texas', music: 'yankee',
      units: [
        mine('tra', 'Travis at the north wall', 'texian', 36, 0, 43, 30, { leader: { name: 'William Barret Travis', look: 'travis' }, note: 'A lawyer, twenty-six years old. He signed his last letter "Victory or death" and underlined it.' }),
        mine('wes', 'West wall', 'texian', 30, 23, -6, 24, { face: 90 }), mine('low', 'Low barracks and gate', 'texian', 24, 6, -69, 20, { face: 180, note: 'Jim Bowie is in one of these rooms, too ill to stand up.' }),
        mine('cro', 'Crockett and the Tennesseans', 'texian', 22, -24, -67, 16, { face: 180, leader: { name: 'David Crockett', look: 'tennessee' }, note: 'He lost his seat in Congress in August and came here looking for land.' }),
        mine('lon', 'Men of the long barracks', 'texian', 34, -22, -10, 26, { face: 90 }), mine('gon', 'The men from Gonzales', 'texian', 32, -2, -30, 16, { note: 'Thirty-two of them rode in through the Mexican lines on the eighth night, when it was already plain how this would end.' }),
        mine('g1', 'Guns of the north wall', 'texgun', 10, 10, 41, 2), mine('g2', 'The 18-pounder', 'texgun', 5, 21, -70, 1, { face: 90, note: 'The biggest gun between New Orleans and Mexico City. There is not much powder for it.' }), mine('g3', 'Gun at the palisade', 'texgun', 5, -28, -65, 1, { face: 180 }),
      ],
      play: {
        who: 'William Barret Travis', goal: { kind: 'hold', zone: [0, -14, 30], t: 190 }, time: 192,
        task: 'Hold the plaza until sunrise.',
        brief: 'You have an old mission with a quarter of a mile of wall round it and fewer than two hundred men to put on the wall. The Mexican army has been shelling you for twelve days. A red flag flies from the church in town, which means no prisoners. The guns stopped last night so that everyone would sleep, and it worked. It is half past five and there is something moving in the dark on the north side.',
        tip: 'There are not enough of you to man every wall. The north side is the weakest and they know it. Keep men in the middle of the plaza, because somewhere they will get over.',
        zone: [[-22, -71, 24, 44], [-52, -44, -34, 12], [-33, -66, -14, -46]],
        start: { tra: plan(hold(), -8, -14, 18), wes: plan(hold(), 10, -14, 18, 90), low: plan(hold(), 0, -28, 16, 180), cro: plan(hold(), -8, -50, 14, 180), lon: plan(hold(), -8, 4, 18), gon: plan(hold(), 6, 14, 18), g1: plan(hold(), 0, 28, 2), g2: plan(hold(), 14, -46, 1, 180), g3: plan(hold(), -16, -56, 1, 180) },
        best: { tra: plan(hold(), 0, 44, 36), wes: plan(hold(), 24, 0, 22, 90), low: plan(hold(), 8, -68, 20, 180), cro: plan(hold(), -24, -66, 16, 180), lon: plan(hold(once('tra', 'breaks'), [0, 0]), -18, 32, 14, 300), gon: plan(hold(once('tra', 'fights'), [0, 36]), 0, 8, 26), g1: plan(hold(), 12, 42, 2), g2: plan(hold(), 21, 36, 1, 0), g3: plan(hold(), -28, -64, 1, 180) },
      },
    },
    {
      name: 'The army of Mexico', short: 'Mexicans', color: '#2f7a4a', flag: 'mexico', music: 'deguello',
      units: [
        theirs('duq', 'Column of Colonel Duque', 'soldado', 300, -6, 124, 20, { note: 'The Toluca battalion, straight at the north wall.' }, charge(at(4), [-4, 58])),
        theirs('cos', 'Column of General Cos', 'soldado', 280, 78, 104, 18, { face: 215, leader: { name: 'Martín Perfecto de Cos', look: 'sanmartin' }, note: 'He lost this same fort in December and promised never to come back with a gun.' }, charge(at(4), [36, 54])),
        theirs('rom', 'Column of Colonel Romero', 'soldado', 260, -124, 34, 18, { face: 100 }, charge(at(6), [-62, 26], [-34, 34])),
        theirs('mor', 'Light infantry of Colonel Morales', 'soldado', 110, -28, -140, 16, { face: 0 }, charge(at(6), [-24, -84])),
        theirs('zap', 'Grenadiers and sappers', 'zapador', 270, 17, 149, 20, { note: 'The reserve. The bands are with them, and they will play the call that means no quarter.' }, charge(at(52), [6, 58])),
        theirs('dra', 'Dolores lancers', 'mexlancer', 50, -137, -48, 17, { face: 60, note: 'Riding round the outside to catch anyone who runs.' }, hold(), charge(once('mor', 'breaks'))),
      ],
      play: {
        who: 'General Antonio López de Santa Anna', goal: { kind: 'take', zone: [0, -14, 30], t: 190 }, time: 192,
        task: 'Take the plaza before sunrise.',
        brief: 'You could wait two days for the heavy guns and knock the walls flat. Your officers would like to wait. You have marched this army six hundred miles through snow to make an example, and you would like it to be a loud one. Four columns go in from four sides before it is light. They have orders not to shout. Somebody will shout.',
        tip: 'Men bunch up under a wall and get shot there. Hit several sides at the same moment so that there are not enough rifles for all of them, then send the reserve in where the first men get over.',
        zone: [[-120, 74, 110, 164], [-160, -60, -84, 74], [50, -164, 110, 74], [-90, -164, 50, -110]],
        start: { duq: plan(charge(), -6, 116, 20), cos: plan(charge(at(45)), -6, 146, 18, 180), rom: plan(charge(at(90)), -50, 130, 18, 160), mor: plan(hold()), zap: plan(hold(), 44, 146, 20), dra: plan(hold()) },
        best: { duq: plan(charge(start, [-8, 58]), -8, 90, 20), cos: plan(charge(start, [22, 58]), 34, 90, 20, 200), rom: plan(charge(at(2), [-40, 34]), -90, 40, 18, 100), mor: plan(charge(at(2), [-24, -84]), -24, -118, 16, 0), zap: plan(charge(at(10), [6, 58]), 8, 120, 24), dra: plan(charge(at(60), [-40, -100])) },
      },
    },
  ],
  numbers: 'Around 200 defenders, on a wall that needed several times as many, and about 1,600 Mexican soldiers in the assault. All the fighting men inside were killed. The Mexican army lost between 400 and 600.',
  after: 'The first two rushes were beaten back. The third went over the north wall, where Travis had been one of the first to die. The defenders ran for the barracks and were killed there room by room, and it was over by half past six. A few women and children and Travis\'s slave Joe were let go. Six weeks later Santa Anna\'s army was caught during its afternoon rest at San Jacinto and beaten in eighteen minutes by men shouting the name of this place.',
};
