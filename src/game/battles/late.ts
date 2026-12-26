import type { Paint } from '../../world/field.ts';
import type { Battle } from '../battle.ts';
import { advance, at, charge, hold, houses, mine, near, once, plan, props, shells, skirmish, start, strewn, theirs } from './kit.ts';

export const balaclava: Battle = {
  id: 'balaclava', name: 'Balaclava', date: '25 October 1854', day: [10, 25], year: 1854, place: 'North Valley, Crimea', era: 'Crimean War', men: 2,
  field: {
    size: 500, geo: [44.545, 33.635, 80, 4], relief: 0.3, biome: 'steppe', sky: 'afternoon', hours: [11.2, 12.2], wind: 0.5, forest: 0.08, forestKind: ['oak', 'bush'], bushes: 4, rocks: 1.5,
    edits: [{ t: 'level', at: [0, 0], r: 260, k: 0.8 }, { t: 'ridge', pts: [[150, -230], [140, -60], [146, 90], [130, 230]], w: 76, h: 19 }, { t: 'ridge', pts: [[-156, -230], [-146, -60], [-150, 90], [-134, 230]], w: 76, h: 17 }],
    paint: [
      { t: 'breastwork', pts: [[-158, 28], [-140, 24], [-124, 34]], style: 'earth', side: 1 }, { t: 'breastwork', pts: [[-160, -60], [-142, -64], [-126, -54]], style: 'earth', side: 1 }, { t: 'road', pts: [[-190, -240], [-150, -60], [-154, 90], [-130, 240]], w: 5 }, { t: 'crop', poly: [[-60, -60], [40, -66], [50, 20], [-54, 24]], crop: 'scrub' }, { t: 'crop', poly: [[-90, 110], [90, 106], [94, 170], [-96, 174]], crop: 'stubble' },
    ],
  },
  sides: [
    {
      name: 'The British cavalry', short: 'British', color: '#b0342b', flag: 'britain1801', banners: { cha: 'tricolor' }, music: 'grenadiers',
      units: [
        mine('l13', '13th Light Dragoons', 'lightbrig', 62, -22, -160, 31, { leader: { name: 'Lord Cardigan', look: 'lightbrig' }, note: 'He hates Lord Lucan, who is his boss and his brother-in-law.' }), mine('l17', '17th Lancers', 'lightbrig', 64, 40, -160, 32), mine('h11', '11th Hussars', 'lightbrig', 60, 10, -178, 30, { note: 'In cherry red trousers.' }), mine('l4', '4th Light Dragoons', 'lightbrig', 58, -24, -196, 29), mine('h8', '8th Hussars', 'lightbrig', 52, 34, -196, 26),
        mine('hvy', 'Scots Greys and Royals', 'heavybrig', 80, -40, -226, 27, { note: 'This morning they charged uphill into 2,000 Russians and won.' }), mine('cha', 'Chasseurs d\'Afrique', 'chasafr', 70, 80, -220, 24, { note: 'French, on small grey Algerian horses. Nobody gave them a muddled order.' }),
      ],
      play: {
        who: 'the Light Brigade', goal: { kind: 'kill', unit: 'don', flight: true }, time: 165,
        task: 'Silence the guns at the end of the valley.',
        brief: 'Lord Raglan can see everything from his hill and wrote an order. You are in the valley and can see almost nothing. The man who brought the order waved an arm, more or less, at the far end: a mile and a quarter of open grass, guns in front, guns on the left, guns on the right. Somebody has blundered.',
        tip: 'Those guns on the hills will fire at whatever comes first. It does not have to be you.',
        zone: [[-90, -240, 100, -140]],
        start: { l13: plan(hold()), l17: plan(hold()), h11: plan(hold()), l4: plan(hold()), h8: plan(hold()), hvy: plan(hold()), cha: plan(hold()) },
        best: { cha: plan(charge(start, [120, -40], [130, 30]), 90, -190, 18), hvy: plan(charge(start, [-100, -60], [-136, 30]), -80, -190, 20), l13: plan(charge(at(9), [-20, 60], [-14, 170]), -24, -160, 31), l17: plan(charge(at(9), [26, 60], [16, 170]), 38, -160, 32), h11: plan(charge(at(11), [4, 60], [0, 170]), 8, -174, 30), l4: plan(charge(at(13), [-20, 60], [-16, 172]), -24, -190, 29), h8: plan(charge(at(13), [24, 60], [18, 172]), 34, -190, 26) },
      },
    },
    {
      name: 'The Russian army', short: 'Russians', color: '#3a6a4a', flag: 'russia', music: 'tsar',
      units: [
        theirs('don', 'Don Cossack battery', 'rusgun54', 48, 0, 176, 8, { note: 'Eight guns across the mouth of the valley.' }), theirs('gfe', 'Guns on the Fedyukhin Heights', 'rusgun54', 24, 122, 6, 4, { face: 250, fixed: true }), theirs('gca', 'Guns on the Causeway Heights', 'rusgun54', 18, -132, 16, 3, { face: 110, fixed: true }), theirs('ode', 'Odessa Regiment', 'russline', 110, -128, 50, 28, { face: 110 }), theirs('vla', 'Vladimir Regiment', 'russline', 100, 128, 60, 25, { face: 250 }),
        theirs('ing', 'Ingermanland Hussars', 'russhussar', 90, 34, 214, 23, charge(near(60))), theirs('kie', 'Kiev Hussars', 'russhussar', 90, -34, 214, 23, charge(near(60))), theirs('ura', 'Ural Cossacks', 'cossack', 80, 0, 236, 20, charge(near(40))),
      ],
      play: {
        who: 'General Pavel Liprandi', goal: { kind: 'rout', share: 0.75 }, rules: [{ kind: 'keep', unit: 'don' }], time: 150,
        task: 'Stop the charge before it reaches the guns.',
        brief: 'You have guns on two ridges and across the end of the valley between them. Nobody would ride into that. Some of your officers think the English horsemen trotting towards you must be drunk. They are keeping very good lines.',
        tip: 'Canister kills at the end, but nothing stops a horse like a wall of bayonets in front of the battery.',
        zone: [[-90, 90, 90, 240], [-170, 20, -110, 90], [110, 20, 170, 90]],
        start: { don: plan(hold(), 0, 110, 8), ode: plan(hold()), vla: plan(hold()), ing: plan(hold()), kie: plan(hold()), ura: plan(hold()) },
        best: { don: plan(hold(), 0, 166, 8), ode: plan(hold(), -24, 140, 40), vla: plan(hold(), 28, 140, 40), ing: plan(charge(near(70)), 80, 170, 23), kie: plan(charge(near(70)), -80, 170, 23), ura: plan(charge(near(40)), 0, 206, 20) },
      },
    },
  ],
  numbers: 'About 670 men of the Light Brigade rode out. 110 were killed, 160 wounded, and only 195 still had a horse afterwards. Around 5,000 Russians held the valley.',
  after: 'It took seven minutes. They reached the guns, cut down the crews, rode through the cavalry behind and then had to come all the way back. The French chasseurs cleared one of the ridges, which is why anybody did. The order had meant a different set of guns altogether. Tennyson read about it in the newspaper and had the poem finished in minutes.',
};

export const littlebighorn: Battle = {
  id: 'littlebighorn', name: 'Greasy Grass', date: '25 June 1876', day: [6, 25], year: 1876, place: 'Little Bighorn River, Montana', era: 'Great Sioux War', men: 1,
  field: {
    size: 420, geo: [45.57, -107.434, 60, 2], relief: 0.55, biome: 'prairie', sky: 'cumulus', hours: [16, 17.5], wind: 0.7, weather: 'dust', forest: 0.03, forestKind: ['poplar'], bushes: 6, rocks: 0.3,
    edits: [{ t: 'level', at: [0, -100], r: 130, k: 0.7 }, { t: 'ridge', pts: [[120, 40], [60, 70], [0, 96], [-60, 124]], w: 50, h: 13 }, { t: 'cut', pts: [[-60, -90], [-50, -20], [-30, 40]], w: 6, d: 2.4, soft: 10 }],
    paint: [
      { t: 'river', pts: [[-210, -150], [-110, -166], [-30, -146], [60, -166], [210, -150]], w: 14, d: 1.4, fords: [[0, -152, 26], [-120, -165, 20]] }, { t: 'trees', at: [[-150, -172], [-90, -184], [-60, -170], [40, -180], [90, -176], [150, -170], [-30, -186], [120, -190]], kind: 'poplar' }, { t: 'rough', poly: [[-90, -40], [-10, -46], [6, 30], [-80, 40]] }, { t: 'crop', poly: [[20, -70], [120, -80], [130, 0], [30, 10]], crop: 'scrub' },
    ],
  },
  sides: [
    {
      name: 'Lakota and Cheyenne', short: 'Lakota', color: '#b0522a', flag: 'lakota', music: 'lakota',
      units: [
        mine('gal', 'Gall\'s Hunkpapa', 'lakotabow', 110, 80, -90, 28, { note: 'His wives and children were killed at the first shots this morning.' }), mine('cra', 'Crazy Horse and the Oglala', 'lakota', 100, -90, -100, 25, { leader: { name: 'Crazy Horse', look: 'crazyhorse' }, note: 'No war bonnet, one feather. He took his time getting ready.' }), mine('two', 'Two Moons and the Cheyenne', 'lakota', 80, -53, -115, 20, { leader: { name: 'Two Moons', look: 'warbonnet' } }), mine('lam', 'Lame White Man\'s Cheyenne', 'lakotabow', 110, 0, -84, 28), mine('min', 'Hump and the Miniconjou', 'lakota', 80, 30, -112, 20), mine('san', 'Spotted Eagle\'s Sans Arc', 'lakotabow', 100, 39, -74, 25), mine('you', 'The young men', 'lakotabow', 100, -41, -75, 25, { note: 'They have promised to die today, and danced about it last night.' }),
      ],
      play: {
        who: 'Crazy Horse, Gall and Two Moons', goal: { kind: 'rout', share: 0.9 }, time: 170,
        task: 'Leave no soldiers on the ridge.',
        brief: 'Eight thousand people are camped along the river, because the Black Hills were yours by treaty until somebody found gold in them. This morning soldiers attacked one end of the village. Now more of them are strung out along the ridge above the other end, a few on each hill, too far apart to help one another.',
        tip: 'Long grass and gullies hide men on foot. Shoot from there first, then ride through what is left.',
        zone: [[-160, -140, 160, -60]],
        start: { gal: plan(hold()), cra: plan(hold()), two: plan(hold()), lam: plan(hold()), min: plan(hold()), san: plan(hold()), you: plan(hold()) },
        best: { gal: plan(skirmish(), 100, -70, 28), san: plan(skirmish(), 60, -66, 25), lam: plan(skirmish(), 10, -66, 28), you: plan(advance(start, [-46, 20]), -50, -66, 20), cra: plan(charge(at(26), [-130, 60], [-90, 130]), -140, -80, 20), two: plan(charge(at(34), [-110, 60]), -110, -90, 20), min: plan(charge(at(50), [150, 30]), 146, -80, 16) },
      },
    },
    {
      name: 'The 7th Cavalry', short: '7th Cavalry', color: '#345a9c', flag: 'guidon', music: 'garryowen',
      units: [
        theirs('l', 'L Company', 'uscav', 44, 108, 40, 22, { leader: { name: 'James Calhoun', look: 'uscav' }, note: 'Custer\'s brother-in-law.' }), theirs('i', 'I Company', 'uscav', 38, 66, 74, 19), theirs('c', 'C Company', 'uscav', 38, 40, 46, 19), theirs('e', 'E Company', 'uscav', 38, -50, 76, 19, { note: 'They all ride grey horses.' }), theirs('f', 'F Company', 'uscav', 36, -30, 106, 18), theirs('hq', 'Headquarters', 'uscav', 22, -62, 122, 11, { leader: { name: 'George Custer', look: 'custer' }, note: 'He left the Gatling guns behind because they would slow him down.' }),
      ],
      play: {
        who: 'Lieutenant Colonel George Custer', goal: { kind: 'last', t: 175, keep: 1 / 3 }, time: 177,
        task: 'Still be there when Benteen comes.',
        brief: 'You were afraid the village would run away, so you split your regiment in three and attacked it. It is not running away. It is the largest camp anyone has ever seen on the plains, and all of it is coming up the hill. You have sent a note to Benteen: come on, big village, be quick, bring packs.',
        tip: 'Five companies on five hills are five small fights. Put them on one.',
        zone: [[-120, 20, 140, 170]],
        start: { l: plan(hold(), 128, 30), i: plan(hold(), 112, 120), c: plan(hold(), 34, 30), e: plan(hold(), -104, 34), f: plan(hold(), -34, 152), hq: plan(hold(), -106, 150) },
        best: { l: plan(hold(), -14, 104, 22, 150), i: plan(hold(), -70, 100, 19, 200), c: plan(hold(), -40, 96, 19, 180), e: plan(hold(), -90, 122, 19, 260), f: plan(hold(), -30, 134, 18, 60), hq: plan(hold(), -56, 118, 11, 180) },
      },
    },
  ],
  numbers: 'Custer had 210 men with him here. All of them died. Perhaps 1,500 to 2,000 warriors fought, of whom somewhere between 30 and 100 were killed.',
  after: 'The companies were cut off one after another along the ridge. Warriors who were there said it lasted about as long as it takes a hungry man to eat his dinner. Reno and Benteen, dug in on a hill four miles away, never came. The news reached the cities in the east two days after the country\'s hundredth birthday. Within a year Crazy Horse had surrendered, and four months later he was killed under guard.',
};

export const isandlwana: Battle = {
  id: 'isandlwana', name: 'Isandlwana', date: '22 January 1879', day: [1, 22], year: 1879, place: 'Zululand, South Africa', era: 'Anglo-Zulu War', men: 8,
  field: {
    size: 480, geo: [-28.3565, 30.655, 45, 4], relief: 0.2, biome: 'africa', sky: 'bright', hours: [12.4, 15.2], skies: [{ h: 12.4, sky: 'bright' }, { h: 13.6, sky: 'bright' }, { h: 14.2, sky: 'bright', k: 0.4 }, { h: 14.65, sky: 'bright', k: 0.4 }, { h: 15.2, sky: 'bright' }], wind: 0.5, forest: 0.03, forestKind: ['acacia'], bushes: 6, rocks: 5,
    edits: [
      { t: 'level', at: [0, 0], r: 250, k: 0.85 }, { t: 'tilt', dir: 180, from: 10, to: 150, h: 9 }, { t: 'hill', at: [30, -190], r: 64, rz: 50, h: 20, flat: 0.1 }, { t: 'hill', at: [38, -193], r: 38, rz: 20, h: 25, flat: 0.5, crag: 1 }, { t: 'hill', at: [14, -191], r: 19, rz: 17, h: 22, flat: 0.4, crag: 1 }, { t: 'hill', at: [-52, -188], r: 26, h: 11 }, { t: 'ridge', pts: [[-250, 226], [-80, 210], [70, 206], [250, 190]], w: 64, h: 17 }, { t: 'hill', at: [212, -20], r: 62, h: 18 }, { t: 'hill', at: [-168, 122], r: 34, h: 24 },
      { t: 'cut', pts: [[-236, 6], [-170, 24], [-110, 40], [-58, 70], [-30, 120]], w: 5, d: 1.7, soft: 2, wild: 0.6 }, { t: 'cut', pts: [[84, 160], [70, 60], [96, -20]], w: 4, d: 1.1, soft: 2, wild: 0.6 },
    ],
    paint: [
      { t: 'road', pts: [[-236, -96], [-140, -104], [-40, -146], [-8, -176], [-14, -238]], w: 5 }, { t: 'rough', poly: [[-90, -40], [60, -44], [66, 6], [-96, 10]] }, { t: 'rough', poly: [[90, 100], [170, 90], [180, 160], [100, 164]] },
      ...props('bell', ...Array.from({ length: 24 }, (_, i): [number, number] => [84 - (i % 12) * 14 + (i > 11 ? 5 : 0), i > 11 ? -124 : -112])), ...props('wagon', [-70, -146, 70], [-58, -154, 20], [-84, -140, 110], [-44, -160, 60], [-96, -132, 15]), ...props('wagonopen', [-76, -160, 40], [-62, -168, 80]), ...props('ammo', [-20, -134], [4, -136]), ...props('crates', [-34, -138], [20, -134]), ...props('campfire', [-6, -102], [36, -102], [-50, -102]),
      { t: 'trees', at: [[-120, -160], [112, -90], [150, 60], [-210, -40]], kind: 'acacia' },
    ],
  },
  sides: [
    {
      name: 'The camp', short: 'British', color: '#b0342b', flag: 'britain1801', music: 'harlech',
      units: [
        mine('mos', 'Companies of Mostyn and Cavaye', 'brit79', 22, 76, 6, 22, { face: 40 }), mine('you', 'Companies of Younghusband and Porteous', 'brit79', 22, 34, 10, 22, { face: 15, leader: { name: 'Henry Pulleine', look: 'chard' }, note: 'He is a very good administrator. He has never been in a battle.' }), mine('war', 'Companies of Wardell and Pope', 'brit79', 22, -46, 12, 22, { face: 350 }),
        mine('nn1', 'Natal Native Contingent, left', 'nnc', 26, 56, -20, 13), mine('nn2', 'Natal Native Contingent, right', 'nnc', 26, -10, 8, 13, { note: 'One man in ten was given a rifle, and four bullets for it.' }),
        mine('dur', 'Durnford\'s horsemen', 'natalhorse', 30, -140, 28, 24, { leader: { name: 'Anthony Durnford', look: 'chard' }, note: 'Sotho, Hlubi and Christian converts from Edendale, all of them good shots. They sing a hymn before a fight.' }), mine('pol', 'Mounted police and volunteers', 'natalpol', 14, -98, -4, 14),
        mine('gun', 'Guns of N Battery', 'rml', 10, 6, 2, 2), mine('cam', 'Cooks, clerks and wagon drivers', 'brit79', 24, -4, -132, 12, { note: 'Most of the ammunition is in boxes held shut with one big screw.' }),
      ],
      play: {
        who: 'Lieutenant Colonel Henry Pulleine', goal: { kind: 'hold', zone: [-6, -90, 36], t: 230 }, time: 232,
        task: 'Hold the camp until the rest of the column gets back.',
        brief: 'Lord Chelmsford has taken half the army away to look for the Zulus. The Zulus are five miles behind him, twenty thousand of them, sitting in a valley without a sound, and one of your patrols has just ridden up to the edge and looked in. The wagons were never drawn into a ring, because the ground is hard and it would have taken a week.',
        tip: 'These rifles stop anything that comes from the front. They cannot be everywhere, so do not spread out to meet the enemy. Pull the line in round the tents until every man has another on each side, and keep the mountain at your back.',
        zone: [[-170, -160, 130, 40]],
        start: { mos: plan(hold()), you: plan(hold()), war: plan(hold()), nn1: plan(hold()), nn2: plan(hold()), dur: plan(hold()), pol: plan(hold()), gun: plan(hold()), cam: plan(hold()) },
        best: { mos: plan(hold(), 34, -74, 22, 40), you: plan(hold(), 4, -62, 22, 0), war: plan(hold(), -32, -68, 22, 335), nn1: plan(hold(), 50, -96, 13, 90), nn2: plan(hold(), -56, -98, 13, 270), dur: plan(hold(), -52, -82, 18, 300), pol: plan(hold(), 40, -118, 14, 150), gun: plan(hold(), -10, -64, 2), cam: plan(hold(), -16, -128, 20, 180) },
      },
    },
    {
      name: 'The Zulu kingdom', short: 'Zulus', color: '#3a4148', flag: 'zulu', music: 'zulu',
      units: [
        theirs('udu', 'uDududu and iSangqu, right horn', 'zulu', 230, 176, 150, 34, { face: 200, note: 'They will run behind the mountain and come out on the wagon road.' }, charge(at(2), [176, 40], [130, -110], [86, -210], [0, -226], [-24, -190])),
        theirs('nok', 'uNokhenke', 'zulu', 200, 118, 176, 34, charge(at(8), [110, 40]), hold(at(44)), charge(at(92))), theirs('kha', 'uKhandempemvu', 'zulu', 250, 58, 190, 40, { leader: { name: 'Ntshingwayo kaMahole', look: 'zuluinduna' }, note: 'Seventy years old. He walked here from the royal kraal with everybody else.' }, charge(at(4), [50, 66]), hold(at(40)), charge(at(88))),
        theirs('mxa', 'uMxapho', 'zulu', 190, 2, 196, 34, charge(at(10), [0, 74]), hold(at(44)), charge(at(92))), theirs('mbo', 'uMbonambi', 'zulu', 210, -52, 196, 36, charge(at(10), [-56, 84]), hold(at(44)), charge(at(84), [-90, 0])),
        theirs('ngo', 'iNgobamakhosi', 'zuluyoung', 280, -118, 186, 44, { note: 'The king\'s young regiment, twenty-four years old and very keen to be first.' }, charge(at(6), [-130, 76]), hold(at(44)), charge(at(76), [-150, -40])), theirs('uve', 'uVe, left horn', 'zuluyoung', 190, -196, 170, 34, charge(at(2), [-226, 40], [-190, -80], [-90, -120])),
      ],
      play: {
        who: 'Ntshingwayo kaMahole', goal: { kind: 'take', zone: [-6, -90, 36], t: 220 }, time: 222,
        task: 'Take the camp.',
        brief: 'The army has sat in a valley since yesterday without a fire, waiting for a better day to fight. Now some horsemen have looked over the edge and fired into the uKhandempemvu, and there is no holding anybody back. The plan is the old one. The chest goes straight at them, the two horns run round the sides, and the point where the horns meet is their wagon road.',
        tip: 'The chest is there to be shot at, so do not hurry it. Let it lie down in the grass while the horns run, and get up only when the red line starts looking over its shoulder.',
        zone: [[-236, 96, 236, 232]],
        start: { udu: plan(charge(at(50))), nok: plan(charge(at(25))), kha: plan(charge()), mxa: plan(charge(at(75))), mbo: plan(charge(at(50))), ngo: plan(charge(at(100))), uve: plan(charge(at(125))) },
        best: { udu: plan(charge(start, [176, 40], [130, -110], [86, -210], [0, -226], [-24, -190]), 180, 120, 30, 200), nok: plan(charge(at(44), [90, 0]), 118, 120, 36), kha: plan(charge(at(50)), 46, 120, 44), mxa: plan(charge(at(50)), -10, 120, 40), mbo: plan(charge(at(46)), -64, 120, 40), ngo: plan(charge(at(30), [-140, 0], [-90, -80]), -130, 116, 40), uve: plan(charge(start, [-226, 20], [-180, -90], [-90, -140]), -204, 116, 30) },
      },
    },
  ],
  numbers: 'About 1,750 men in the camp, half of them African troops on the British side, against 20,000 Zulus. More than 1,300 of the defenders were killed and at least 1,000 Zulus.',
  after: 'The line stood half a mile out from the tents and held the centre down for about an hour. Then it was called back, and the regiments got up out of the grass. The horns met behind the camp. At half past two the sun went dark in an eclipse, and by the time it was light again there was nobody left to shoot. Chelmsford\'s column came back after nightfall and slept among the bodies. Britain sent out far more troops, and the kingdom was gone within the year.',
};

export const rorkesdrift: Battle = {
  id: 'rorkesdrift', name: 'Rorke\'s Drift', date: '22 January 1879', day: [1, 22], year: 1879, place: 'Buffalo River, Natal', era: 'Anglo-Zulu War', men: 1,
  field: {
    size: 340, geo: [-28.358, 30.535, 330, 1.6], relief: 0.3, biome: 'africa', sky: 'evening', hours: [16.6, 29.3], skies: [{ h: 16.6, sky: 'evening' }, { h: 18, sky: 'evening' }, { h: 18.7, sky: 'dusk', k: 0.85 }, { h: 19.6, sky: 'nightfall', k: 1.7 }, { h: 20.6, sky: 'night', k: 1.9 }, { h: 27.4, sky: 'night', k: 1.9 }, { h: 29.3, sky: 'dawn', k: 0.6 }], wind: 0.3, forest: 0.08, forestKind: ['acacia'], bushes: 6, rocks: 3,
    edits: [{ t: 'level', at: [0, 0], r: 170, k: 0.85 }, { t: 'hill', at: [10, -170], r: 90, h: 34, flat: 0.1 }, { t: 'tilt', dir: 180, from: -30, to: -18, h: 1.2 }],
    paint: [
      { t: 'house', at: [32, -2], w: 7, l: 18, h: 3, rot: 90, style: 'mission' }, { t: 'house', at: [-30, -6], w: 7, l: 20, h: 3.4, rot: 90, style: 'mission' }, { t: 'breastwork', pts: [[-20, 16], [44, 15]], style: 'mealie' }, { t: 'breastwork', pts: [[-20, -10], [24, -8]].reverse() as [number, number][], style: 'mealie' }, { t: 'breastwork', pts: [[-6, -9], [-7, 15]].reverse() as [number, number][], style: 'bags' }, { t: 'breastwork', pts: [[44, 15], [43, 2]], style: 'mealie' },
      { t: 'wall', pts: [[-56, 18], [-22, 17], [-21, 2]] }, { t: 'wall', pts: [[-56, 18], [-57, 3], [-42, 2]].reverse() as [number, number][] }, { t: 'road', pts: [[170, 50], [60, 40], [-40, 36], [-170, 44]], w: 5 }, { t: 'trees', at: [[30, 46], [44, 50], [58, 46], [22, 54], [70, 56]], kind: 'acacia' }, { t: 'rough', poly: [[-110, 60], [120, 56], [130, 110], [-116, 116]] }, ...props('wagon', [4, -11, 90], [14, -10, 90]), ...props('tent', [-60, -30], [-72, -34], [-60, -42]), ...props('sacks', [-14, 4], [-12, -2], [2, 2]), ...props('ammo', [-10, 8]),
      ...([[39, 17.8], [35.5, 18.2], [31.5, 18.7], [27, 19.4]] as const).map(([x, from]): Paint => ({ t: 'prop', at: [x, -2], kind: 'blaze', rot: 0, up: 5.5, s: 1.35, from })),
    ],
  },
  sides: [
    {
      name: 'B Company, 24th Foot', short: 'British', color: '#b0342b', flag: 'britain1801', music: 'harlech',
      units: [
        mine('cha', 'Chard\'s men', 'brit79', 20, 10, 12, 20, { leader: { name: 'John Chard', look: 'chard' }, note: 'An engineer. He came to mend a ferry.' }), mine('bro', 'Bromhead\'s men', 'brit79', 20, 32, 12, 20, { leader: { name: 'Gonville Bromhead', look: 'brit79' }, note: 'Rather deaf.' }), mine('dal', 'Dalton\'s men', 'brit79', 18, -12, 12, 18, { note: 'He runs the stores. Staying was his idea.' }), mine('sou', 'South wall', 'brit79', 22, 6, -6, 22, { face: 180 }), mine('kra', 'Cattle kraal', 'brit79', 16, -38, 14, 16), mine('bou', 'Bourne\'s men', 'brit79', 18, -2, 2, 9, { note: 'He is twenty-four, a colour sergeant, and everyone calls him the Kid.' }), mine('hos', 'Hospital guard', 'brit79', 14, 41, 8, 14, { face: 90 }), mine('sic', 'Men from the sick beds', 'brit79', 12, -14, -4, 12, { face: 180 }),
      ],
      play: {
        who: 'Lieutenants Chard and Bromhead', goal: { kind: 'hold', zone: [-14, 4, 19], t: 230 }, time: 232,
        task: 'Hold the storehouse until morning.',
        brief: 'Ten miles away 1,300 men have just been wiped out, and two riders have come in to say so. You have a hospital, a storehouse, a hundred men who can stand, and a great many sacks of maize. You cannot run, because of the wounded. The sacks are piled chest high. The Zulu regiments have crossed the river.',
        tip: 'You cannot hold all of it. Decide which wall you will give up, and where you will stand after that.',
        zone: [[-60, -30, 50, 24]],
        start: { cha: plan(hold(), -46, -8, 14), bro: plan(hold(), -46, -14, 14), dal: plan(hold(), -46, -20, 14), sou: plan(hold(), -46, -26, 14), kra: plan(hold(), -25, -23, 16), bou: plan(hold(), -57, -5, 9), hos: plan(hold(), -48, 14, 14), sic: plan(hold(), -46, 7, 12) },
        best: { cha: plan(hold(), 12, 12, 20, 0), bro: plan(hold(start, [-10, 10]), 32, 12, 20, 0), dal: plan(hold(), -10, 12, 18, 0), sou: plan(hold(), 4, -5, 22, 180), kra: plan(hold(), -28, 12, 10, 0), bou: plan(hold(), -8, 4, 9, 0), hos: plan(hold(), 38, 8, 10, 90), sic: plan(hold(), -14, -5, 12, 180) },
      },
    },
    {
      name: 'The Zulu kingdom', short: 'Zulus', color: '#3a4148', flag: 'zulu', music: 'zulu',
      units: [
        theirs('ind', 'iNdlu-yengwe, first rush', 'zuluyoung', 120, 40, 130, 24, { note: 'The young regiment. They missed the battle this morning.' }, charge(at(2))), theirs('in2', 'iNdlu-yengwe, second rush', 'zuluyoung', 110, 110, 40, 22, { face: 250 }, charge(at(14))), theirs('th1', 'uThulwana', 'zulu', 130, 0, 140, 26, { leader: { name: 'Prince Dabulamanzi', look: 'zuluinduna' }, note: 'The king said not to cross the river. His half-brother has crossed the river.' }, charge(at(44))), theirs('th2', 'uThulwana, left', 'zulu', 120, -70, 126, 24, charge(at(60))), theirs('dlo', 'uDloko', 'zulu', 130, 70, 140, 26, charge(at(84))), theirs('dl2', 'uDloko, right', 'zulu', 120, 130, 90, 24, { face: 230 }, charge(at(104))), theirs('dlk', 'iNdluyengwe rear', 'zuluyoung', 110, -120, 70, 22, { face: 130 }, charge(at(124))), theirs('la1', 'Married men, last attack', 'zulu', 120, 20, 156, 24, charge(at(150))),
      ],
      play: {
        who: 'Prince Dabulamanzi', goal: { kind: 'take', zone: [-14, 4, 19], t: 210 }, time: 212,
        task: 'Take the storehouse.',
        brief: 'This morning the army destroyed a British camp while your regiments waited in reserve. You will not go home without washing your spears. Below the hill are two small buildings joined by walls of sacks, and red coats behind them. They can each fire twelve times a minute. You have cowhide shields.',
        tip: 'Every wall is weakest at its corners. Come from two sides in the same breath, and leave nobody standing in the open.',
        zone: [[-150, 60, 150, 164], [90, -20, 160, 60], [-160, -20, -90, 60]],
        start: { ind: plan(hold()), in2: plan(hold()), th1: plan(hold()), th2: plan(hold()), dlo: plan(hold()), dl2: plan(hold()), dlk: plan(hold()), la1: plan(hold()) },
        best: { ind: plan(charge(at(4)), 10, 70, 24), in2: plan(charge(at(4)), 96, 20, 16, 270), th1: plan(charge(at(7)), -10, 80, 26), th2: plan(charge(at(6)), -50, 74, 24), dlo: plan(charge(at(10)), 34, 84, 26), dl2: plan(charge(at(12)), 110, 40, 18, 250), dlk: plan(charge(at(6)), -96, 20, 18, 90), la1: plan(charge(at(16)), -20, 110, 24) },
      },
    },
  ],
  numbers: 'About 150 men, 35 of them patients, against 3,000 to 4,000 Zulus, who came in turns. Seventeen of the garrison died. The Zulus lost at least 350, and many of the wounded were killed next morning.',
  after: 'The hospital roof was set on fire and the patients were pulled out through holes knocked in the walls. By midnight the garrison was down to one small ring of sacks and a few hundred bullets. At dawn the Zulus were gone. Eleven Victoria Crosses were handed out, which also helped people stop asking about the camp. The Zulu kingdom was broken up by the end of the year.',
};

export const adwa: Battle = {
  id: 'adwa', name: 'Adwa', date: '1 March 1896', day: [3, 1], year: 1896, place: 'Adwa, Tigray', era: 'First Italo-Ethiopian War', men: 25,
  field: {
    size: 500, geo: [14.175, 38.93, 80, 10], relief: 0.35, biome: 'africa', sky: 'sunrise', hours: [6.2, 9], skies: [{ h: 6.2, sky: 'sunrise' }, { h: 7.4, sky: 'sunrise' }, { h: 8.6, sky: 'clear' }], wind: 0.4, forest: 0.12, forestKind: ['acacia', 'cypress'], bushes: 5, rocks: 4,
    edits: [{ t: 'level', at: [0, 0], r: 240, k: 0.7 }, { t: 'hill', at: [-70, 40], r: 40, h: 14, flat: 0.15 }, { t: 'hill', at: [60, 110], r: 52, h: 17, flat: 0.2 }, { t: 'hill', at: [170, 30], r: 60, h: 24, flat: 0.1 }, { t: 'hill', at: [-180, -30], r: 60, h: 26, flat: 0.1 }],
    paint: [
      { t: 'road', pts: [[-10, -250], [-20, -100], [10, 20], [-10, 130], [0, 250]], w: 5 }, { t: 'river', pts: [[-250, -130], [-90, -140], [40, -126], [250, -140]], w: 5, shallow: true, d: 0.7 }, { t: 'crop', poly: [[20, -90], [130, -96], [134, -20], [24, -16]], crop: 'stubble' }, { t: 'crop', poly: [[-150, -100], [-50, -104], [-46, -40], [-154, -36]], crop: 'bare' }, { t: 'rough', poly: [[-40, 60], [30, 56], [34, 120], [-36, 126]] },
      ...houses('beehive', [-120, -190, 0, 5, 5, 3], [-104, -200, 40, 5, 5, 3], [-134, -206, 10, 4.6, 4.6, 2.6], [96, -190, 0, 5, 5, 3], [110, -202, 0, 4.6, 4.6, 2.6]), ...props('tentround', [-20, -200], [10, -206], [36, -198], [-44, -210]), ...props('otag', [0, -226, 0]),
    ],
  },
  sides: [
    {
      name: 'The Ethiopian Empire', short: 'Ethiopians', color: '#3f7a3a', flag: 'ethiopia', music: 'ethiopia',
      units: [
        mine('men', 'Guard of Emperor Menelik', 'ethiop', 110, 0, -140, 28, { leader: { name: 'Menelik II', look: 'menelik' }, note: 'He was at mass when the news came that they were attacking.' }), mine('tay', 'Empress Taytu\'s riflemen', 'ethiop', 100, 40, -130, 25, { note: 'She brought 5,000 men of her own, and carries water to the wounded.' }), mine('mak', 'Makonnen of Harar', 'ethiop', 120, -60, -90, 30), mine('alu', 'Ras Alula\'s men', 'ethiop', 110, -130, -90, 28, { note: 'He watched the passes all night. He has beaten Italians before.' }), mine('man', 'Mangasha\'s men of Tigray', 'ethiop', 110, 0, -90, 28), mine('tek', 'Swordsmen of Gojjam', 'ethspear', 140, 60, -90, 35), mine('gon', 'Swordsmen of Gondar', 'ethspear', 130, 120, -90, 33), mine('mik', 'Ras Mikael\'s Oromo horse', 'ethcav', 110, 150, -130, 28), mine('hot', 'Hotchkiss guns', 'hotchkiss', 20, 20, -70, 4, { note: 'Faster than the Italian ones.' }),
      ],
      play: {
        who: 'Emperor Menelik II', goal: { kind: 'rout', share: 0.75 }, time: 240,
        task: 'Destroy the Italian brigades before they join up.',
        brief: 'Italy had you sign a treaty with one meaning in Amharic and another in Italian. You read both. Now their general has marched four brigades through the mountains by night with a bad map, and at sunrise they are miles apart. Your food runs out in two days. They have saved you the trouble of waiting.',
        tip: 'Three small armies are easier than one. Finish the nearest while someone keeps the others busy.',
        zone: [[-190, -200, 190, -60]],
        start: { men: plan(hold()), tay: plan(hold()), mak: plan(hold()), alu: plan(hold()), man: plan(hold()), tek: plan(hold()), gon: plan(hold()), mik: plan(hold()), hot: plan(hold()) },
        best: { tek: plan(charge(at(6), [90, -10]), 96, -76, 35), gon: plan(charge(at(4), [130, -10]), 130, -74, 33), tay: plan(advance(), 60, -72, 25), man: plan(advance(), 24, -72, 28), mik: plan(charge(at(16), [180, 60], [90, 100]), 170, -90, 20), mak: plan(advance(at(10)), -40, -72, 30), alu: plan(advance(at(20)), -110, -72, 28), men: plan(advance(at(60)), 20, -100, 28), hot: plan(hold(), 40, -66, 4) },
      },
    },
    {
      name: 'The Italian army', short: 'Italians', color: '#7a7f88', flag: 'italy', music: 'trumpets',
      units: [
        theirs('al1', 'Albertone\'s askari, 1st battalion', 'askari', 110, 96, 24, 55, { note: 'Eritreans. Their brigade has marched to the wrong hill, because two hills have the same name.' }), theirs('al2', 'Albertone\'s askari, 6th battalion', 'askari', 100, 60, 50, 50), theirs('da1', 'Dabormida\'s brigade', 'italian96', 110, -80, 52, 55, advance(at(40), [-90, 10])), theirs('da2', 'Dabormida\'s second line', 'italian96', 100, -110, 80, 50, advance(at(50), [-100, 30])), theirs('ari', 'Arimondi\'s brigade', 'italian96', 110, 0, 120, 55, advance(at(30), [20, 90])), theirs('ber', 'Bersaglieri', 'italian96', 90, 51, 120, 45, { leader: { name: 'General Baratieri', look: 'italian96' }, note: 'Rome sent a telegram saying he fights like a man with a wasting disease.' }), theirs('ell', 'Ellena\'s reserve', 'italian96', 110, 0, 180, 55, advance(at(80), [0, 130])), theirs('gu1', 'Mountain battery, left', 'mountain', 15, 84, 36, 3), theirs('gu2', 'Mountain battery, right', 'mountain', 15, -60, 60, 3),
      ],
      play: {
        who: 'General Oreste Baratieri', goal: { kind: 'exit', edge: 'n', share: 0.35 }, time: 210,
        task: 'Get a third of your men out of the mountains.',
        brief: 'You wanted to retreat. The prime minister wanted a victory, and has already sent your replacement. Three columns set out by moonlight to take three hills, using a sketch somebody drew from memory. It is light now. Your left is four miles ahead of everybody else and the hillsides are moving.',
        tip: 'Someone has to stay behind and shoot. Leave in turns.',
        zone: [[-170, 0, 170, 200]],
        start: { al1: plan(hold()), al2: plan(hold()), da1: plan(hold()), da2: plan(hold()), ari: plan(hold()), ber: plan(hold()), ell: plan(hold()), gu1: plan(hold()), gu2: plan(hold()) },
        best: { al1: plan(hold(), 40, 100, 55), al2: plan(hold(start), -20, 100, 50), da1: plan(advance(at(4), [-40, 242]), -40, 150, 40), da2: plan(advance(start, [-20, 242]), -20, 180, 40), ari: plan(advance(at(4), [30, 242]), 30, 150, 40), ber: plan(hold(), -70, 104, 45), ell: plan(advance(start, [10, 242]), 14, 196, 40), gu1: plan(hold(), 10, 110, 3), gu2: plan(hold(), 30, 112, 3) },
      },
    },
  ],
  numbers: '17,700 Italians and askari against about 100,000 Ethiopians, most of whom had rifles. Not all of the emperor\'s army fits on this field. Some 6,000 on the Italian side were killed, and about 4,000 Ethiopians.',
  after: 'The brigades were destroyed one at a time and were never within sight of each other. It was the clearest defeat a European army had suffered in Africa. In Rome crowds shouted "Long live Menelik" at their own government, which fell. Italy recognised Ethiopia as independent. Green, yellow and red became the colours of half the new flags on the continent.',
};

export const beersheba: Battle = {
  id: 'beersheba', name: 'Beersheba', date: '31 October 1917', day: [10, 31], year: 1917, place: 'Beersheba, Palestine', era: 'First World War', men: 3,
  field: {
    size: 520, geo: [31.225, 34.83, 290, 5], relief: 0.3, biome: 'desert', sky: 'gold', hours: [16.2, 17.25], skies: [{ h: 16.2, sky: 'gold' }, { h: 16.7, sky: 'gold' }, { h: 17.2, sky: 'sunset', k: 0.9 }], wind: 0.5, weather: 'dust', forest: 0.02, forestKind: ['palm'], bushes: 4, rocks: 2.5,
    edits: [{ t: 'level', at: [0, 40], r: 260, k: 0.85 }],
    paint: [
      { t: 'trench', pts: [[-130, 62], [-84, 56], [-40, 62], [0, 56], [44, 62], [90, 56], [134, 62]], w: 1.8 }, { t: 'trench', pts: [[-90, 98], [-40, 92], [10, 98], [60, 92], [100, 98]], w: 1.8 }, { t: 'river', pts: [[-260, 190], [-110, 182], [20, 196], [260, 184]], w: 9, d: 0.5, shallow: true }, { t: 'road', pts: [[14, -260], [6, -60], [-6, 80], [0, 260]], w: 5 },
      ...houses('mud', [-40, 140, 4, 8, 7, 3], [-60, 150, -10, 7, 7, 3], [-46, 162, 8, 7, 8, 3.4], [36, 142, -6, 8, 7, 3], [56, 150, 12, 7, 7, 3], [44, 166, 2, 8, 8, 3.4], [-24, 170, 30, 7, 7, 3], [74, 164, -4, 7, 8, 3], [-80, 166, 6, 7, 7, 3]), ...houses('stone', [22, 172, 0, 8, 14, 5], [-6, 178, 90, 8, 12, 5]), { t: 'house', at: [62, 178], w: 4, l: 4, h: 13, rot: 0, style: 'tower' }, ...props('well', [0, 138], [16, 146], [-16, 148]), { t: 'trees', at: [[-10, 132], [12, 156], [-30, 150], [28, 156], [84, 176], [-70, 176]], kind: 'palm' }, ...props('tentround', [-100, 130], [-112, 138], [100, 132], [112, 140]),
    ],
  },
  sides: [
    {
      name: 'Australian Light Horse', short: 'Australians', color: '#a87a2c', flag: 'australia', music: 'matilda',
      units: [
        mine('a4', '4th Light Horse, A Squadron', 'lighthorse', 70, 60, -190, 35, { note: 'Farm boys from Victoria.' }), mine('b4', '4th Light Horse, B Squadron', 'lighthorse', 70, 60, -212, 35), mine('a12', '12th Light Horse, A Squadron', 'lighthorse', 70, -60, -190, 35, { note: 'From New South Wales. They have sharpened their bayonets to use as swords.' }), mine('b12', '12th Light Horse, B Squadron', 'lighthorse', 70, -60, -212, 35), mine('l11', '11th Light Horse', 'lighthorse', 70, 0, -236, 35, { leader: { name: 'William Grant', look: 'lighthorse' } }), mine('vic', 'Machine Gun Squadron', 'vickers', 18, -120, -170, 6), mine('bty', 'Notts Battery, Horse Artillery', 'qf13', 15, 127, -192, 3),
      ],
      play: {
        who: 'Brigadier General William Grant', goal: { kind: 'take', zone: [0, 142, 26], t: 150 }, time: 152,
        task: 'Take the wells before dark.',
        brief: 'Your horses have not had a drink for two days. The only water within a day\'s ride is behind those trenches, and the sun is going down. You are mounted infantry. You have no swords and nobody has trained you to charge. It is four miles of flat ground. "Put Grant straight at it," said the general.',
        tip: 'They set their rifle sights for slow men. Spread out and ride faster than they can turn the sights down.',
        zone: [[-170, -250, 170, -150]],
        start: { a4: plan(hold()), b4: plan(hold()), a12: plan(hold()), b12: plan(hold()), l11: plan(hold()), vic: plan(hold()), bty: plan(hold()) },
        best: { a4: plan(charge(start, [40, 40], [10, 140]), 60, -170, 35), b4: plan(charge(at(3), [40, 40], [0, 140]), 60, -194, 35), a12: plan(charge(start, [-40, 40], [-10, 140]), -60, -170, 35), b12: plan(charge(at(3), [-40, 40], [0, 140]), -60, -194, 35), l11: plan(charge(at(6), [0, 40], [0, 140]), 0, -220, 35), vic: plan(hold(), -120, -156, 6), bty: plan(hold(), 120, -160, 3) },
      },
    },
    {
      name: 'The Ottoman garrison', short: 'Ottomans', color: '#2f7a52', flag: 'turkey', music: 'ottoman',
      units: [
        theirs('r1', '48th Regiment, left trench', 'ottoman17', 60, -90, 60, 40), theirs('r2', '48th Regiment, centre', 'ottoman17', 60, 0, 60, 40), theirs('r3', '48th Regiment, right trench', 'ottoman17', 60, 90, 60, 40, { note: 'Mostly Arab conscripts who have been here since spring.' }), theirs('r4', 'Second trench', 'ottoman17', 60, 0, 96, 40), theirs('mg1', 'Machine guns, left', 'maxim', 9, -50, 62, 3), theirs('mg2', 'Machine guns, right', 'maxim', 9, 50, 62, 3), theirs('fg', 'Field guns', 'ottfield', 15, 20, 124, 3, { note: 'Their German officers wanted to blow up the wells an hour ago.' }),
      ],
      play: {
        who: 'Ismet Bey', goal: { kind: 'hold', zone: [0, 142, 26], t: 130 }, time: 132,
        task: 'Keep them away from the wells.',
        brief: 'It has been a long day of shelling, and the infantry attack from the other side has worn out your reserves. Now there is a dust cloud to the south-east. Mounted infantry always gets off its horses at about a mile and walks. You have ranged your rifles for that. It has just passed the mile mark at a gallop.',
        tip: 'Machine guns need a clear view down the plain, and somebody has to be left near the wells in case.',
        zone: [[-150, 40, 150, 130]],
        start: { r1: plan(hold(), -120, 60), r2: plan(hold(), -112, 96), r3: plan(hold(), 120, 60), r4: plan(hold(), 112, 96), mg1: plan(hold(), -130, 72), mg2: plan(hold(), 130, 72), fg: plan(hold(), -120, 122) },
        best: { r1: plan(hold(), -64, 57, 40), r2: plan(hold(), 0, 56, 40), r3: plan(hold(), 64, 57, 40), r4: plan(hold(), 0, 95, 40), mg1: plan(hold(), -34, 58, 3), mg2: plan(hold(), 34, 58, 3), fg: plan(hold(), 0, 116, 3) },
      },
    },
  ],
  numbers: '800 riders made the charge. 31 were killed and 36 wounded, with at least 70 horses. The garrison lost over 500 dead and 1,500 prisoners.',
  after: 'They started at a trot and covered the last two miles at a gallop. The defenders forgot to lower their sights and most of the shots went over. Some riders jumped the trenches and rode on into the town, and others got down and fought in them. The horses drank. It is remembered as one of the last great cavalry charges that worked. There is a statue of one of the riders in the town today.',
};

export const cambrai: Battle = {
  id: 'cambrai', name: 'Cambrai', date: '20 November 1917', day: [11, 20], year: 1917, place: 'Flesquières Ridge, France', era: 'First World War', men: 4,
  field: {
    size: 520, geo: [50.085, 3.105, 20, 5], relief: 0.4, biome: 'autumn', sky: 'mist', hours: [8, 16.2], skies: [{ h: 8, sky: 'mist', k: 1.35 }, { h: 10, sky: 'mist' }, { h: 13, sky: 'mist' }, { h: 16.1, sky: 'dusk', k: 1.15 }], wind: 0.2, forest: 0.12, forestKind: ['bare', 'bare', 'autumn'], bushes: 3, rocks: 0,
    edits: [{ t: 'level', at: [0, 0], r: 250, k: 0.8 }, { t: 'ridge', pts: [[-240, 110], [-60, 116], [70, 112], [240, 104]], w: 90, h: 9 }],
    paint: [
      { t: 'wire', pts: [[-190, 0], [-60, 4], [60, 0], [190, 4]] }, { t: 'wire', pts: [[-190, 8], [-60, 12], [60, 8], [190, 12]] }, { t: 'trench', pts: [[-190, 30], [-150, 24], [-110, 30], [-70, 24], [-30, 30], [10, 24], [50, 30], [90, 24], [130, 30], [180, 24]], w: 2.4 }, { t: 'trench', pts: [[-150, 86], [-110, 80], [-70, 86], [-30, 80], [10, 86], [50, 80], [90, 86], [140, 80]], w: 2.4 }, { t: 'wire', pts: [[-150, 68], [0, 64], [140, 68]], gaps: [[-40, 66, 8]] },
      { t: 'road', pts: [[20, -260], [10, -80], [0, 60], [8, 260]], w: 5 }, ...houses('brick', [-20, 134, 6, 6, 9, 4.6], [24, 130, -8, 6, 9, 4.6], [44, 144, 20, 6, 9, 4.6], [-46, 148, 0, 6, 9, 4.6], [6, 156, 90, 6, 10, 4.6]), ...houses('ruin', [-66, 140, 12, 7, 8, 4], [70, 136, -20, 7, 8, 4], [-8, 144, 40, 7, 8, 4]), { t: 'house', at: [28, 166], w: 7, l: 15, h: 5.4, rot: 6, style: 'church' }, { t: 'wall', pts: [[-90, 122], [-30, 118], [60, 118], [96, 124]], style: 'brick', gaps: [[4, 118, 5]] }, { t: 'mud', poly: [[-200, -20], [200, -24], [204, 40], [-204, 44]] }, { t: 'wood', poly: [[-250, -160], [-180, -166], [-176, -80], [-250, -76]], n: 40, kind: 'bare' }, shells(3, 40, [-215, -70, 215, 150]),
    ],
  },
  sides: [
    {
      name: 'The British Third Army', short: 'British', color: '#b0342b', flag: 'tommy', music: 'allies',
      units: [
        mine('d1', 'D Battalion tanks', 'mark4', 4, -70, -120, 4, { note: 'Four miles an hour, 50 degrees inside, and no springs.' }), mine('e1', 'E Battalion tanks', 'mark4', 4, 60, -120, 4), mine('e2', 'Tanks, second wave', 'mark4', 4, 0, -170, 4, { note: 'Each carries a bundle of sticks to drop in the trench.' }), mine('sea', '6th Seaforth Highlanders', 'tommy', 80, -80, -150, 40), mine('gor', '5th Gordon Highlanders', 'tommy', 80, 0, -144, 40), mine('bla', '6th Black Watch', 'tommy', 80, 80, -150, 40), mine('arg', '8th Argylls', 'tommy', 80, -40, -196, 40), mine('vic', 'Machine Gun Corps', 'vickers', 18, 130, -130, 6),
      ],
      play: {
        who: 'the 51st Highland Division and the Tank Corps', goal: { kind: 'take', zone: [0, 128, 36], t: 270 }, time: 272,
        task: 'Take the village on the ridge.',
        brief: 'For three years attacks have gone the same way: a week of shelling, then men walking into machine guns. This morning there was no shelling. There are 378 tanks sitting in the mist with their engines running. Your own general does not trust them and has told the infantry to keep well back.',
        tip: 'Tanks crush the wire and scare the men behind it. Infantry has to be close enough to use the gap, and guns kill tanks.',
        zone: [[-200, -230, 200, -90]],
        start: { d1: plan(hold()), e1: plan(hold()), e2: plan(hold()), sea: plan(hold()), gor: plan(hold()), bla: plan(hold()), arg: plan(hold()), vic: plan(hold()) },
        best: { d1: plan(advance(start, [-40, 40], [-20, 120]), -50, -100, 4), e1: plan(advance(start, [40, 40], [20, 120]), 50, -100, 4), e2: plan(advance(start, [0, 40], [0, 120]), 0, -108, 4), sea: plan(advance(at(6), [-50, 40], [-20, 124]), -54, -124, 30), gor: plan(advance(at(6), [0, 40], [0, 124]), 0, -130, 30), bla: plan(advance(at(6), [50, 40], [20, 124]), 54, -124, 30), arg: plan(advance(at(20), [0, 40], [0, 124]), 0, -156, 40), vic: plan(advance(at(10), [80, 0]), 100, -110, 6) },
      },
    },
    {
      name: 'The German 54th Division', short: 'Germans', color: '#56626a', flag: 'kaiser', music: 'axis',
      units: [
        theirs('t1', '84th Regiment, left trench', 'german17', 60, -80, 28, 40), theirs('t2', '84th Regiment, right trench', 'german17', 60, 70, 28, 40), theirs('t3', '27th Reserve, second trench', 'german17', 70, 0, 84, 46), theirs('kre', 'Krebs\'s men in the village', 'german17', 70, 0, 124, 46, { leader: { name: 'Major Krebs', look: 'german17' }, note: 'He was told to hold with 600 men, and did.' }), theirs('mg1', 'Machine guns, front', 'mg08', 12, 0, 30, 4), theirs('mg2', 'Machine guns, village', 'mg08', 12, -40, 116, 4), theirs('f1', 'Field guns behind the ridge', 'fk96', 15, 70, 130, 3, { note: 'The only gunners on the front who have practised shooting at moving targets.' }), theirs('f2', 'Field guns, right', 'fk96', 15, -90, 130, 3),
      ],
      play: {
        who: 'Major Krebs, 27th Reserve Regiment', goal: { kind: 'hold', zone: [0, 128, 36], t: 250 }, time: 252,
        task: 'Hold the village until night.',
        brief: 'This is the quietest part of the line, where tired divisions are sent to rest. Out of the mist come several hundred iron boxes, flattening wire that was supposed to stop anything. Rifle bullets bounce off. Your division once had a commander whose brother fought tanks in France, and he made the gunners practise.',
        tip: 'Pull the field guns out of their pits and put them where they can look straight down the slope.',
        zone: [[-180, 16, 180, 180]],
        start: { t1: plan(hold()), t2: plan(hold()), t3: plan(hold(), 0, 60), kre: plan(hold(), 100, 60), mg1: plan(hold()), mg2: plan(hold(), -120, 60), f1: plan(hold(), 120, 170), f2: plan(hold(), -130, 170) },
        best: { t1: plan(hold(), -60, 84, 40), t2: plan(hold(), 56, 84, 40), t3: plan(hold(), 0, 83, 46), kre: plan(hold(), 0, 122, 46), mg1: plan(hold(), 20, 84, 4), mg2: plan(hold(), -24, 84, 4), f1: plan(hold(), 50, 108, 3), f2: plan(hold(), -56, 108, 3) },
      },
    },
  ],
  numbers: '378 fighting tanks attacked along six miles. 179 were out of action by nightfall, 65 of them from shellfire. Four miles were gained in a day, which elsewhere had taken four months.',
  after: 'The Hindenburg Line was broken before breakfast. Flesquières was the one place that held, because the infantry stayed too far behind its tanks and the guns on the ridge shot them one by one. Church bells were rung in England for the first time in the war. Ten days later a German counterattack took nearly everything back, and showed how it would be done without tanks.',
};

// the rest of the town, out of reach of the fighting
function town(): Paint[] {
  let k = 11; const r = () => (k = (k * 16807) % 2147483647) / 2147483647, o: Paint[] = [];
  for (let z = -60; z <= 640; z += 34) for (let x = -660; x <= 660; x += 33) { const a = r(), b = r(), c = r(), d = r(), out = Math.max(Math.abs(x), Math.abs(z)), far = out > 245; if ((Math.abs(x) < 206 && z < 206) || a < (far ? 0.3 : 0.16) || (Math.abs(x) < 9 && z < 320) || (out > 460 && b < 0.4)) continue; o.push({ t: 'house', at: [Math.round(x + b * 9), Math.round(z + c * 9)], w: 11 + Math.round(d * 6), l: 10 + Math.round(b * 4), h: c < 0.5 ? 8.7 : 5.8, rot: Math.round(d * 10 - 5), style: far ? 'husk' : a < 0.34 ? 'burnt' : 'ruin' }); }
  return o; }
export const edsonsridge: Battle = {
  id: 'edsonsridge', name: 'Edson\'s Ridge', date: '13 September 1942', day: [9, 13], year: 1942, place: 'Guadalcanal, Solomon Islands', era: 'Second World War', men: 4,
  field: {
    size: 420, geo: [-9.4469, 160.0475, 190, 2.4], relief: 0.15, biome: 'jungle', sky: 'darkness', hours: [21, 23], haze: 2, wind: 0.2, flares: [[-52, 62], [58, 34], [-44, 14], [40, 78]], forest: 0.9, forestKind: ['mango', 'palm'], bushes: 10, rocks: 0.5,
    edits: [{ t: 'level', at: [0, 0], r: 240, k: 0.9 }, { t: 'ridge', pts: [[10, -230], [2, -130], [-6, -50], [4, 30], [0, 96]], w: 46, h: 12 }, { t: 'hill', at: [-4, -56], r: 44, h: 9, flat: 0.25 }, { t: 'hill', at: [2, 54], r: 36, h: 6, flat: 0.25 }],
    paint: [
      { t: 'wood', poly: [[-208, -230], [-58, -230], [-52, -90], [-58, 0], [-50, 70], [-26, 112], [28, 112], [48, 70], [52, 0], [48, -90], [58, -230], [208, -230], [208, 210], [-208, 210]], n: 78, kind: 'mango' }, { t: 'wood', poly: [[-208, -230], [-54, -230], [-48, -90], [-54, 0], [-46, 70], [-24, 108], [26, 108], [44, 70], [48, 0], [44, -90], [54, -230], [208, -230], [208, 210], [-208, 210]], n: 46, kind: 'palm' }, { t: 'crop', poly: [[-208, -230], [-60, -230], [-54, -90], [-60, 0], [-52, 72], [-28, 114], [30, 114], [50, 72], [54, 0], [50, -90], [60, -230], [208, -230], [208, 210], [-208, 210]], crop: 'scrub' },
      { t: 'trench', pts: [[-42, -66], [-40, -36], [-20, -18], [2, -14], [24, -20], [38, -40], [38, -68]], w: 1.1 }, { t: 'trench', pts: [[-26, 62], [-8, 78], [12, 78], [30, 60]], w: 1.1 }, { t: 'wire', pts: [[-40, -4], [0, 2], [40, -8]] }, { t: 'road', pts: [[14, -210], [4, -120], [-2, -60], [4, 20], [0, 84]], w: 3 },
      ...props('crates', [6, -94], [-12, -98]), ...props('ammo', [0, -78], [10, -74]), ...props('sacks', [-10, -40], [8, -38], [-2, -30]), ...props('tent', [18, -140, 20], [-12, -150, 80]), shells(31, 26, [-44, -80, 44, 100]),
    ],
  },
  sides: [
    {
      name: '1st Marine Raiders and Parachutists', short: 'Marines', color: '#5f7a3e', flag: 'usa44', music: 'marines',
      units: [
        mine('rb', 'Raiders, B Company', 'marine', 32, -22, -22, 26, { face: 340, note: 'Sixty of them are left. They have been in the line for two days without sleep.' }), mine('rc', 'Raiders, A and C Companies', 'marine', 38, 26, -28, 28, { face: 25 }), mine('par', '1st Parachute Battalion', 'marine', 54, 0, 68, 44, { note: 'They have not jumped out of an aeroplane since they got here. They have walked.' }), mine('hq', 'Edson\'s command post', 'marine', 18, -2, -54, 10, { leader: { name: 'Merritt Edson', look: 'marine42' }, note: 'He stands ten metres behind the line all night with bullet holes in his collar.' }),
        mine('mg1', 'Machine guns', 'browning42', 9, 0, -20, 3), mine('mg2', 'Machine guns on Hill 80', 'browning42', 6, 2, 72, 2), mine('mor', 'Mortars', 'mortar42', 9, 0, -96, 3), mine('m5', '2nd Battalion, 5th Marines', 'marine', 46, 10, -190, 23, { arrive: 130, fixed: true, note: 'The last reserve on the island.', ai: [hold(start, [0, -70])] }),
      ],
      play: {
        who: 'Lieutenant Colonel Merritt Edson', goal: { kind: 'hold', zone: [-4, -54, 26], t: 230 }, time: 232,
        task: 'Hold Hill 123, the last high ground before the airfield.',
        brief: 'You told headquarters that they would come along this ridge, and headquarters called it a rest area. The airfield is a mile behind you, and whoever has the airfield has the island. You stood on a grenade box this afternoon and told your men that there was nobody else. There are 840 of you. It is dark, what light there is comes from flares, and somebody down in the jungle is shouting.',
        tip: 'The front hill has jungle on three sides. You can hold it for a while, or you can have those men back on the next hill where the machine guns are. The machine guns are what counts.',
        zone: [[-46, -120, 46, 92]],
        start: { rb: plan(hold(), -34, 40, 26, 320), rc: plan(hold(), 34, 40, 28, 40), par: plan(hold(), 0, 72, 44), hq: plan(hold(), 0, 30, 10), mg1: plan(hold(), 0, 60, 3), mg2: plan(hold(), 5, 79, 2), mor: plan(hold(), 0, 10, 3) },
        best: { rb: plan(hold(), -26, -26, 26, 330), rc: plan(hold(), 26, -28, 28, 30), par: plan(hold(near(46), [0, -34]), 0, 30, 36), hq: plan(hold(), 0, -48, 12), mg1: plan(hold(), 0, -20, 3), mg2: plan(hold(), 0, -28, 2), mor: plan(hold(), 0, -88, 3) },
      },
    },
    {
      name: 'Kawaguchi\'s brigade', short: 'Japanese', color: '#b0342b', flag: 'japan', music: 'battotai',
      units: [
        theirs('k1', 'Kokusho\'s battalion', 'ija', 110, -110, 40, 28, { face: 130, note: 'Major Kokusho goes first, with his sword drawn. He will not live through the night.' }, charge(at(3))), theirs('k2', 'Kokusho\'s second company', 'ija', 100, -90, 90, 26, { face: 145 }, charge(at(20))), theirs('t1', 'Tamura\'s battalion', 'ija', 110, 10, 136, 28, { note: 'Six hundred men. A quarter of them will be on their feet tomorrow.' }, charge(at(34))), theirs('t2', 'Tamura\'s second company', 'ija', 110, -20, 164, 28, charge(at(62))),
        theirs('w1', 'Watanabe\'s company', 'ija', 80, 110, 30, 22, { face: 240, note: 'The rest of this battalion got lost in the jungle and never came.' }, charge(at(48))), theirs('t3', 'Tamura\'s last company', 'ija', 110, 24, 182, 28, charge(at(104))), theirs('k3', 'Kokusho\'s survivors', 'ija', 60, -120, -30, 20, { face: 100 }, charge(at(140))),
      ],
      play: {
        who: 'Major General Kiyotake Kawaguchi', goal: { kind: 'take', zone: [-4, -54, 26], t: 220 }, time: 222,
        task: 'Take the hill and open the way to the airfield.',
        brief: 'You were told there were two thousand Americans on this island. There are twelve thousand. Your men have cut their way through the jungle for a week with bayonets, and the food for the march was left behind at a village the Americans have since burned. The rice runs out tomorrow. But the ridge is narrow, the wire is one strand, and your soldiers are very good at night.',
        tip: 'The guns on that hill can kill one battalion at a time. Give them three.',
        zone: [[-150, 100, 150, 196], [-150, -36, -60, 100], [60, -20, 150, 100]],
        start: { k1: plan(charge()), k2: plan(charge(at(40))), t1: plan(charge(at(80))), t2: plan(charge(at(110))), w1: plan(hold()), t3: plan(hold()), k3: plan(hold()) },
        best: { k1: plan(charge(at(14), [-50, -20]), -110, 20, 26, 120), k2: plan(charge(at(10), [-40, 10]), -84, 70, 26, 140), t1: plan(charge(at(4)), 0, 116, 30), t2: plan(charge(at(8)), -30, 126, 28), w1: plan(charge(at(14), [50, -20]), 104, 10, 22, 250), t3: plan(charge(at(8)), 34, 126, 28), k3: plan(charge(at(18), [-50, -50]), -110, -14, 20, 110) },
      },
    },
  ],
  numbers: 'About 840 Marines on the ridge against 3,000 Japanese. Kawaguchi lost around 830 killed in the whole attack, the Marines a little over 100.',
  after: 'The Parachutists were pushed off the front hill, and Edson pulled everything back round the last one. The big guns behind the airfield fired 2,000 rounds, closer and closer to their own line. A few Japanese got through to the runway and died there. The survivors walked back through the jungle for a week without food. Three weeks earlier Tokyo had thought of Guadalcanal as a small job, and from then on it sent everything it had.',
};

export const stalingrad: Battle = {
  id: 'stalingrad', name: 'Stalingrad', date: '15 September 1942', day: [9, 15], year: 1942, place: 'Stalingrad, on the Volga', era: 'Second World War', men: 5,
  field: {
    size: 420, geo: [48.708, 44.52, 290, 3], relief: 0.4, biome: 'city', sky: 'ember', haze: 1.9, hours: [16.5, 19.3], skies: [{ h: 16.5, sky: 'ember' }, { h: 17.7, sky: 'ember' }, { h: 18.6, sky: 'nightfall', k: 1.6 }, { h: 19.3, sky: 'night', k: 2.3 }], wind: 0.5, weather: 'ash', forest: 0.02, forestKind: ['bare'], bushes: 0.4, rocks: 0.6,
    edits: [{ t: 'level', at: [0, 20], r: 220, k: 0.85 }, { t: 'tilt', dir: 0, from: -150, to: -96, h: 9 }],
    paint: [
      { t: 'sea', edge: 's', at: 172, wob: 5, wide: 430 }, { t: 'road', pts: [[0, -150], [6, -60], [0, 40], [4, 300]], w: 9, paved: true }, { t: 'road', pts: [[-300, -20], [-60, -16], [60, -22], [300, -16]], w: 9, paved: true }, { t: 'road', pts: [[-300, 92], [0, 96], [300, 90]], w: 8, paved: true },
      ...houses('ruin', [-34, 8, 0, 14, 12, 8.7], [-62, 6, 4, 12, 12, 5.8], [-94, 10, -4, 14, 11, 8.7], [-36, 60, 2, 12, 14, 5.8], [-74, 62, -6, 14, 12, 8.7], [30, -46, 0, 12, 12, 5.8], [62, -48, 6, 14, 12, 8.7], [-34, -52, 0, 13, 12, 8.7], [-70, -50, -4, 13, 12, 5.8], [96, -46, 2, 12, 12, 8.7], [-110, -46, 8, 12, 12, 5.8], [36, 126, 0, 14, 12, 8.7], [70, 128, 5, 12, 13, 5.8], [-40, 128, -4, 14, 12, 8.7], [-84, 126, 3, 13, 12, 5.8], [-116, 60, 10, 12, 12, 5.8], [112, 124, -8, 12, 12, 8.7], [150, 28, 4, 13, 12, 8.7], [184, 24, -3, 14, 12, 5.8], [-150, 14, 2, 13, 12, 8.7], [-184, 58, -5, 12, 12, 5.8], [156, 126, 3, 14, 12, 5.8]),
      { t: 'house', at: [52, 44], w: 16, l: 34, h: 8.7, rot: 88, style: 'ruin' }, ...houses('burnt', [-150, -52, 6, 7, 8, 5.4], [-172, -72, -10, 7, 8, 6], [-190, -40, 20, 7, 9, 5], [148, -56, 0, 7, 8, 5.8], [174, -74, 12, 7, 8, 5], [194, -44, -16, 7, 9, 6.2], [-150, 176, 8, 7, 8, 5.4], [172, 176, -8, 7, 8, 5.8]), ...town(),
      { t: 'rough', poly: [[20, 16], [92, 14], [94, 74], [22, 76]] }, { t: 'rough', poly: [[-120, -34], [-20, -36], [-18, 0], [-122, 2]] },
      { t: 'breastwork', pts: [[-20, -32], [18, -30]], style: 'bags' }, { t: 'trench', pts: [[-120, -74], [-80, -78], [-40, -74], [0, -78], [40, -74], [90, -78]] }, { t: 'wall', pts: [[96, 24], [98, 58]], style: 'brick' }, { t: 'wall', pts: [[20, 80], [90, 82]], style: 'brick' },
      ...props('hedgehog', [-8, 20], [8, 24], [0, -10], [-14, 84], [12, 88], [40, -20], [-50, -18]), ...props('barrels', [30, -32], [-50, 24]), ...props('fire', [-62, 10], [70, -46], [-84, 128], [56, 60], [112, 120]), ...props('fountain', [30, 8, 0]), ...props('heap', [-20, 20], [20, -58], [-52, -40], [84, -30], [-88, 34], [24, 104], [-60, 104], [78, 4]),
      ...[...Array(15)].flatMap((_, i): Paint[] => [{ t: 'prop', at: [20 + i * 12.6, 64], kind: 'rails', rot: 0 }, { t: 'prop', at: [20 + i * 12.6, 69], kind: 'rails', rot: 0 }]), ...props('boxcar', [120, 64, 0], [127.8, 64, 0]), ...props('boxcarb', [146, 69, 0], [153.8, 69, 1]), ...props('pole', [20, 74, 90], [54, 74, 90], [88, 74, 90], [122, 74, 90], [156, 74, 90], [190, 74, 90], [-176, -26, 0], [-138, -25, 0], [-100, -24, 0], [-62, -23, 0], [68, -29, 0], [106, -26, 0], [144, -24, 0], [182, -23, 0]),
      shells(5, 44, [-190, -92, 190, 190]), ...strewn('litter', 8, 120, [-170, -90, 170, 150]), ...props('tram', [-26, -22, 4], [92, 91, 2]), ...props('wreck_t34', [22, -4, 150]), ...props('wreck_pz4', [-16, 112, 200], [84, 98, 80]),
      { t: 'bridge', from: [0, -156], to: [0, -186], w: 4, style: 'wood' }, ...props('boat', [-34, -176, 80], [46, -178, 100], [-90, -177, 95], [12, -190, 4]), ...props('crates', [6, -152], [-9, -150], [40, -152]), ...props('sacks', [10, -149]), ...props('barrels', [-14, -153], [44, -148]),
      ...props('works', [-760, 330, 20], [-880, 60, -14]), ...props('elevator', [640, 120, 70]), ...([[-246, 250, 3], [236, 272, 3.4], [-270, 70, 2.6], [-640, 300, 8], [-800, 130, 9], [420, 420, 6], [-120, 560, 7]] as const).map(([x, z, s]): Paint => ({ t: 'prop', at: [x, z], kind: 'fire', s })),
    ],
  },
  sides: [
    {
      name: '13th Guards Rifle Division', short: 'Soviets', color: '#b8342c', flag: 'ussr', music: 'allies',
      units: [
        mine('g1', '42nd Guards, 1st Battalion', 'sovrifle', 80, -30, -110, 40, { leader: { name: 'Alexander Rodimtsev', look: 'sovcommissar' }, note: 'They crossed the Volga in the dark, in fishing boats, under fire.' }), mine('g2', '42nd Guards, 2nd Battalion', 'sovrifle', 80, 43, -103, 40), mine('g3', '39th Guards', 'sovrifle', 80, -93, -117, 40, { note: 'A thousand of them have no rifles yet. Ammunition is on the next boat.' }), mine('s1', 'Assault group Chervyakov', 'sovsmg', 60, 10, -96, 30), mine('s2', 'Assault group Fedoseyev', 'sovsmg', 60, 80, -96, 30), mine('mx', 'Maxim guns', 'sovmaxim', 12, 0, -84, 4), mine('zi', '76 mm guns', 'zis', 10, -50, -86, 2),
      ],
      play: {
        who: 'Alexander Rodimtsev', goal: { kind: 'take', zone: [52, 44, 26], t: 250 }, time: 252,
        task: 'Take back the railway station.',
        brief: 'The Germans are two hundred metres from the river. If they reach the landing stage there is no more Stalingrad to defend. Your division crossed last night and has gone straight from the boats into the fighting. The station has changed hands several times since yesterday. Nobody expects you to live long, so nobody is giving you detailed orders.',
        tip: 'Stay close to them. Their tanks and guns cannot help men who are in the next room to yours.',
        zone: [[-150, -140, 150, -70]],
        start: { g1: plan(hold()), g2: plan(hold()), g3: plan(hold()), s1: plan(hold()), s2: plan(hold()), mx: plan(hold()), zi: plan(hold()) },
        best: { s1: plan(charge(at(6), [14, 0], [40, 40]), 14, -76, 20), s2: plan(charge(at(6), [110, 0], [70, 44]), 112, -78, 20), g2: plan(advance(at(12), [20, 0], [50, 40]), 40, -92, 40), g1: plan(advance(at(12), [0, 0], [40, 50]), 0, -96, 40), g3: plan(advance(at(4), [-60, 20]), -80, -92, 40), mx: plan(hold(), 10, -74, 4), zi: plan(hold(), 0, -72, 2) },
      },
    },
    {
      name: 'The German 71st Division', short: 'Germans', color: '#5f676a', flag: 'reich', music: 'axis',
      units: [
        theirs('w1', '194th Infantry, 1st Battalion', 'wehr', 80, 50, 26, 40), theirs('w2', '194th Infantry, 2nd Battalion', 'wehr', 80, -41, 33, 40, advance(at(24), [-30, -20])), theirs('w3', '191st Infantry', 'wehr', 80, 40, 84, 40, advance(at(40), [50, 40])), theirs('w4', '211th Infantry', 'wehr', 70, -80, 90, 35, advance(at(30), [-70, 0])), theirs('pz', 'Assault tanks', 'panzer4', 3, 0, 96, 3, advance(at(14), [2, 0])), theirs('mg', 'Machine guns in the station', 'mg42', 12, 59, 21, 4), theirs('pk', 'Anti-tank guns', 'pak', 10, -4, 60, 2),
      ],
      play: {
        who: 'Alexander von Hartmann', goal: { kind: 'take', zone: [0, -112, 28], t: 290 }, time: 292,
        task: 'Reach the ferry landing on the Volga.',
        brief: 'Your orders say the city was to fall in August. It is September. From the station you can see the river, and the boats bringing more men across it every night. Every ruin has to be taken twice, once above ground and once in the cellar. You have tanks. They do not like corners.',
        tip: 'Keep the tanks on the wide street with infantry on both sides of them.',
        zone: [[-150, 10, 150, 170]],
        start: { w1: plan(hold()), w2: plan(hold()), w3: plan(hold()), w4: plan(hold()), pz: plan(hold()), mg: plan(hold()), pk: plan(hold()) },
        best: { w1: plan(advance(at(4), [16, -60], [0, -110]), 20, 20, 30), w2: plan(advance(at(4), [-16, -60], [0, -110]), -18, 20, 30), w3: plan(advance(at(12), [10, -60], [0, -110]), 20, 50, 30), w4: plan(advance(at(12), [-10, -60], [0, -110]), -18, 50, 30), pz: plan(advance(start, [2, -60], [0, -106]), 0, 24, 3), mg: plan(advance(at(10), [0, -30]), 0, 36, 4), pk: plan(hold(), 6, 16, 2) },
      },
    },
  ],
  numbers: '10,000 men of the 13th Guards crossed the river that week. Three months later 320 were left. The battle as a whole killed or wounded around two million people.',
  after: 'The station changed hands fifteen times in five days. The guardsmen were pushed back to a strip along the bank and stayed on it. A sergeant called Pavlov held one apartment block for two months. In November two Soviet armies met behind the city, and the 71st Division was among the 300,000 men inside. Few of them came home.',
};

export const snipe: Battle = {
  id: 'snipe', name: 'Outpost Snipe', date: '27 October 1942', day: [10, 27], year: 1942, place: 'El Alamein, Egypt', era: 'Second World War', men: 2,
  field: {
    size: 520, geo: [30.79, 28.87, 280, 5], relief: 0.3, biome: 'sand', sky: 'clear', hours: [9, 17.4], skies: [{ h: 9, sky: 'clear' }, { h: 15.2, sky: 'clear' }, { h: 16.5, sky: 'gold' }, { h: 17.4, sky: 'sunset', k: 0.8 }], wind: 0.6, weather: 'dust', forest: 0, forestKind: ['bush'], bushes: 5, rocks: 1.2,
    edits: [{ t: 'level', at: [0, 0], r: 280, k: 0.85 }, { t: 'ridge', pts: [[-220, 150], [-60, 160], [80, 154], [220, 146]], w: 70, h: 6 }, { t: 'ridge', pts: [[-60, -34], [0, -28], [60, -34]], w: 30, h: 2 }, { t: 'ridge', pts: [[190, -60], [180, 40]], w: 50, h: 5 }],
    paint: [
      { t: 'breastwork', pts: [[-66, -46], [-40, -34], [-14, -30]], style: 'bags' }, { t: 'breastwork', pts: [[14, -30], [40, -34], [66, -46]], style: 'bags' }, { t: 'trench', pts: [[-30, -40], [-10, -36], [10, -40], [30, -36]] }, { t: 'rough', poly: [[-120, 20], [-20, 14], [-16, 70], [-124, 76]] }, { t: 'rough', poly: [[60, 40], [160, 34], [166, 90], [66, 96]] }, ...props('ammo', [-20, -60], [16, -62], [30, -58]), ...props('barrels', [-34, -66], [44, -66]), ...props('fire', [110, 120], [-90, 130]), shells(9, 18, [-180, -80, 180, 140]), ...props('wreck_pz4', [-134, 34, 25], [146, 62, 130], [-176, 98, 70]), ...props('wreck_sherman', [128, -96, 200]), ...props('barrels', [-122, 30]),
    ],
  },
  sides: [
    {
      name: 'The Rifle Brigade', short: 'British', color: '#b0342b', flag: 'tommy', music: 'allies',
      units: [
        mine('a', 'A Company guns', 'sixpdr', 10, -50, -44, 2), mine('b', 'B Company guns', 'sixpdr', 10, 50, -44, 2), mine('c', 'C Company guns', 'sixpdr', 10, 0, -36, 2, { leader: { name: 'Vic Turner', look: 'aussie42' }, note: 'He is loading a gun himself.' }), mine('s', 'Calistan\'s gun and one more', 'sixpdr', 10, -90, -70, 2, { note: 'He will knock out nine tanks, and brew tea on the last one\'s bonnet.' }), mine('ra', '239 Battery', 'sixpdr', 10, 90, -70, 2), mine('r1', 'Riflemen, west side', 'aussie42', 50, -30, -44, 25), mine('r2', 'Riflemen, east side', 'aussie42', 50, 34, -44, 25), mine('vi', 'Machine guns', 'vickers42', 9, 0, -54, 3),
      ],
      play: {
        who: 'Lieutenant Colonel Victor Turner', goal: { kind: 'hold', zone: [0, -46, 40], t: 230 }, time: 232,
        task: 'Hold the outpost.',
        brief: 'You drove out here in the dark to a dip in the ground, and in the dark it turned out to be the wrong dip. Now it is light, and you are alone with nineteen small guns a mile inside the enemy lines. Rommel has ordered an armoured counterattack this afternoon. You are in the way of it.',
        tip: 'Head on, their armour is thick. Set the guns apart, so that any tank facing one shows its side to another.',
        zone: [[-130, -120, 130, -20]],
        start: { a: plan(hold(), -13, -24, 2), b: plan(hold(), 13, -24, 2), c: plan(hold(), 0, -24, 2), s: plan(hold(), -26, -24, 2), ra: plan(hold(), 26, -24, 2), r1: plan(hold(), -60, -90), r2: plan(hold(), 60, -90), vi: plan(hold(), 0, -100) },
        best: { a: plan(hold(), -60, -46, 2, 340), b: plan(hold(), 60, -46, 2, 20), c: plan(hold(), 0, -34, 2), s: plan(hold(), -110, -80, 2, 330), ra: plan(hold(), 110, -80, 2, 30), r1: plan(hold(), -34, -36, 25), r2: plan(hold(), 34, -36, 25), vi: plan(hold(), 0, -44, 3) },
      },
    },
    {
      name: 'Panzer Army Africa', short: 'Axis', color: '#626a5c', flag: 'desertreich', music: 'axis',
      units: [
        theirs('p1', '21st Panzer, 1st company', 'panzer4', 5, 60, 170, 5, advance(at(4))), theirs('p2', '21st Panzer, 2nd company', 'panzer4', 5, -60, 170, 5, advance(at(24))), theirs('p3', '15th Panzer', 'panzer4', 5, 120, 190, 5, advance(at(70), [120, 0])), theirs('p4', 'Italian tanks of Littorio', 'panzer4', 4, -130, 180, 4, { note: 'Captain Preve attacks from the flank with everything he has.' }, advance(at(56), [-130, 0])), theirs('g1', 'Panzergrenadiers, left', 'afrika', 60, 19, 134, 40, advance(at(16))), theirs('g2', 'Panzergrenadiers, right', 'afrika', 60, -40, 130, 40, advance(at(40))), theirs('pk', 'Anti-tank guns', 'pakdesert', 10, 0, 140, 2), theirs('g3', 'Bersaglieri', 'afrika', 50, -111, 134, 34, advance(at(80))),
      ],
      play: {
        who: 'the counterattack at Kidney Ridge', goal: { kind: 'take', zone: [0, -46, 40], t: 230 }, time: 232,
        task: 'Overrun the outpost.',
        brief: 'The British have broken into the minefields and must be thrown out today, before there is no fuel left to do it with. Between you and them is a shallow dip with some small guns in it. It should take ten minutes. It took ten minutes this morning too.',
        tip: 'Do not drive past them. Tanks from two sides at once, and infantry close enough to finish the crews.',
        zone: [[-180, 90, 180, 210]],
        start: { p1: plan(hold()), p2: plan(hold()), p3: plan(hold()), p4: plan(hold()), g1: plan(hold()), g2: plan(hold()), g3: plan(hold()), pk: plan(hold()) },
        best: { p1: plan(advance(at(10), [30, 0], [0, -46]), 50, 120, 5), p2: plan(advance(at(10), [-30, 0], [0, -46]), -50, 120, 5), p3: plan(advance(start, [150, -40], [40, -50]), 160, 110, 5), p4: plan(advance(start, [-150, -40], [-40, -50]), -160, 110, 4), g1: plan(advance(), 24, 100, 40), g2: plan(advance(), -30, 100, 40), g3: plan(advance(), -90, 100, 34), pk: plan(hold(), 0, 96, 2) },
      },
    },
  ],
  numbers: 'Fewer than 300 men and 19 guns. They were attacked by about 90 tanks through the day and knocked out more than 50 tanks and self-propelled guns. 72 of the defenders were killed or wounded.',
  after: 'They held all day with no water, no doctor and no artillery support, because the radio had been hit. By evening gun crews were down to three rounds each. Turner, wounded in the head, got the Victoria Cross. A committee was sent out later to count the wrecks, because nobody at headquarters believed the numbers. Rommel had lost the tanks he needed to stop the breakthrough a week later.',
};

export const omaha: Battle = {
  id: 'omaha', name: 'Omaha Beach', date: '6 June 1944', day: [6, 6], year: 1944, place: 'Colleville-sur-Mer, Normandy', era: 'Second World War', men: 3,
  field: {
    size: 480, geo: [49.3635, -0.8735, 205, 2], relief: 0.15, biome: 'coast', sky: 'overcast', hours: [6.8, 9], haze: 2.6, wind: 0.8, forest: 0.12, forestKind: ['oak', 'bush'], bushes: 7, rocks: 0,
    edits: [{ t: 'level', at: [0, 0], r: 270, k: 0.95 }, { t: 'tilt', dir: 0, from: 36, to: 116, h: 26 }, { t: 'cut', pts: [[116, 30], [110, 80], [92, 130], [70, 200], [66, 240]], w: 20, d: 0, soft: 26, grade: [1, 25] }, { t: 'cut', pts: [[-196, 30], [-190, 90], [-206, 150], [-200, 240]], w: 18, d: 0, soft: 26, grade: [1, 25] }, { t: 'ridge', pts: [[-240, 5], [-80, 7], [90, 4], [240, 7]], w: 5, h: 1.3 }, { t: 'cut', pts: [[-70, 34], [-58, 52], [-60, 70], [-46, 88], [-40, 112]], w: 2, d: 2.2, soft: 9, wild: 0.7 }],
    paint: [
      { t: 'sea', edge: 's', at: 112, wob: 4, beach: 112 }, { t: 'road', pts: [[104, 24], [106, 80], [90, 130], [70, 200], [64, 240]], w: 4 }, { t: 'road', pts: [[-240, 178], [-80, 172], [70, 180], [240, 170]], w: 5 }, { t: 'marsh', poly: [[-140, 16], [-30, 18], [-34, 38], [-136, 36]] }, { t: 'crop', poly: [[-120, 130], [20, 128], [24, 168], [-116, 166]], crop: 'wheat' }, { t: 'crop', poly: [[-150, 46], [40, 48], [36, 104], [-146, 102]], crop: 'scrub' },
      { t: 'wire', pts: [[-230, 13], [-120, 15]] }, { t: 'wire', pts: [[-96, 15], [-34, 14]] }, { t: 'wire', pts: [[-12, 14], [70, 15]] }, { t: 'wire', pts: [[92, 14], [228, 13]] },
      { t: 'trench', pts: [[30, 92], [48, 84], [66, 86], [82, 78]], w: 1.5 }, { t: 'trench', pts: [[142, 62], [158, 54], [176, 58]], w: 1.5 }, { t: 'trench', pts: [[-172, 96], [-154, 88], [-136, 94]], w: 1.5 }, { t: 'trench', pts: [[-58, 122], [-36, 116], [-16, 120]], w: 1.5 },
      ...houses('bunker', [90, 60, 215, 7, 6, 2.7], [132, 50, 160, 7, 6, 2.7], [-166, 74, 185, 7, 6, 2.7]), ...houses('stone', [30, 196, 10, 7, 12, 4.4], [52, 206, 84, 7, 11, 4.4], [-10, 200, 96, 7, 13, 4.4], [10, 214, 20, 6, 10, 4]), ...houses('church', [84, 212, 90, 9, 22, 7]), { t: 'hedge', pts: [[-116, 170], [-60, 168], [20, 170]] }, { t: 'hedge', pts: [[-122, 128], [-118, 166]] },
      ...props('lcvp', ...[-176, -134, -92, -50, -8, 34, 76, 118, 160].map((x, i): [number, number, number] => [x, -136 - ((i * 5) % 7), 262 + ((i * 7) % 15)])), ...props('hedgehog', ...Array.from({ length: 34 }, (_, i): [number, number, number] => [-198 + (i % 17) * 25 + ((i * 7) % 11), i > 16 ? -84 - ((i * 5) % 9) : -60 - ((i * 3) % 8), i * 37])), ...props('beachlog', ...Array.from({ length: 26 }, (_, i): [number, number, number] => [-200 + i * 16 + ((i * 5) % 7), -92 - ((i * 7) % 8), 80 + ((i * 13) % 21)])), ...props('beachgate', ...[-170, -118, -60, 4, 52, 108, 166].map((x, i): [number, number, number] => [x, -101 - ((i * 3) % 4), 84 + i * 3])), ...props('wreck_sherman', [-24, -78, 100]), ...props('fire', [-24, -78]), ...props('crates', [-70, -30], [48, -44], [102, -36]), shells(3, 9, [-150, 40, 150, 120]),
    ],
  },
  sides: [
    {
      name: '16th Infantry Regiment', short: 'Americans', color: '#2f5da8', flag: 'usa44', music: 'allies',
      units: [
        mine('e', 'E Company', 'gi', 48, 60, -112, 24, { note: 'Every man carries at least thirty kilos and has been seasick since three in the morning.' }), mine('f', 'F Company', 'gi', 48, 124, -112, 24), mine('eng', 'Gap assault teams', 'gi', 26, 10, -112, 14, { note: 'Engineers and sailors. Their job is to blow up the obstacles while everybody hides behind them.' }), mine('tk', 'Tanks of the 741st', 'sherman', 4, -40, -108, 4, { note: 'Twenty-nine were fitted with canvas floats and sent to swim the last three miles. Twenty-seven of those sank.' }),
        mine('g', 'G Company', 'gi', 52, -20, -112, 26, { arrive: 34, leader: { name: 'Joe Dawson', look: 'gi' }, note: 'They land between two strongpoints, by luck.' }), mine('h', 'H Company machine guns', 'browninggi', 9, 60, -110, 3, { arrive: 38 }), mine('l', 'L Company', 'gi', 44, 150, -112, 22, { arrive: 58, note: 'Half an hour late, with 125 men left out of 200.' }), mine('i', 'I Company', 'gi', 48, 90, -112, 24, { arrive: 84 }), mine('k', 'K Company', 'gi', 48, -70, -112, 24, { arrive: 96 }),
      ],
      play: {
        who: 'Colonel George Taylor', goal: { kind: 'take', zone: [-20, 140, 30], t: 240 }, time: 242,
        task: 'Get to the top of the bluff.',
        brief: 'The bombers waited an extra few seconds so as not to hit your boats, and dropped 13,000 bombs on the fields behind the beach. There is not one crater in the sand to hide in. The two ways off the beach are valleys, and the plan is to go up them. The Germans know that too, and have put a strongpoint on each side of both. There are 300 metres of open sand, and the tide is coming in.',
        tip: 'The plan says to take the valleys. Everything in the valleys was built to kill people who take the valleys. Look at the slope in between.',
        zone: [[-206, -121, 206, -103]],
        start: { e: plan(charge(start, [100, 0], [108, 80])), f: plan(charge(start, [112, 0], [110, 80])), eng: plan(advance(start, [40, -60])), tk: plan(advance(start, [0, -50])), g: plan(charge(start, [90, 0], [108, 80])), h: plan(hold()), l: plan(charge(start, [120, 0], [110, 80])), i: plan(charge(start, [110, 0], [108, 80])), k: plan(charge(start, [90, 0], [106, 80])) },
        best: { e: plan(charge(start, [-24, 10], [-30, 80], [-20, 140]), -20, -112, 20), f: plan(charge(start, [-60, 10], [-50, 80], [-24, 140]), -76, -112, 20), eng: plan(charge(at(4), [-22, 14], [-20, 90]), 18, -112, 12), tk: plan(advance(start, [30, -40]), 40, -110, 4), g: plan(charge(start, [-20, 12], [-24, 90], [-16, 140]), -20, -112, 22), h: plan(hold(), 40, -106, 3), l: plan(charge(start, [-50, 10], [-46, 90], [-24, 140]), -66, -112, 20), i: plan(charge(start, [-20, 12], [-20, 90], [-10, 140]), -14, -112, 20), k: plan(charge(start, [-60, 12], [-50, 90], [-20, 140]), -60, -112, 20) },
      },
    },
    {
      name: '352nd Infantry Division', short: 'Germans', color: '#59615a', flag: 'reich', music: 'axis',
      units: [
        theirs('r62', 'Strongpoint 62', 'wehr', 16, 58, 90, 16, { note: 'Twenty-seven soldiers, and thirteen men from the artillery who came to look through the range-finder.' }), theirs('m62', 'Machine guns of 62', 'mg42', 9, 58, 84, 3, { note: 'One of the gunners will say later that he fired 13,000 rounds this morning.' }), theirs('p62', '75 mm gun', 'pak', 5, 88, 72, 1), theirs('r61', 'Strongpoint 61', 'wehr', 12, 158, 60, 12), theirs('m61', 'Machine guns of 61', 'mg42', 6, 155, 49, 2), theirs('r64', 'Strongpoint 64', 'wehr', 12, -152, 96, 12), theirs('m64', 'Machine guns of 64', 'mg42', 6, -155, 85, 2),
        theirs('gap', 'Outposts between the strongpoints', 'wehr', 12, -36, 122, 12, { note: 'A mile of slope and a dozen men. The minefield was supposed to do the rest.' }), theirs('mgp', 'Machine gun in the gap', 'mg42', 3, -36, 116, 1), theirs('res', 'Reserve company', 'wehr', 34, 40, 190, 17, { arrive: 110, fixed: true, note: 'The rest of the reserve was sent west at three in the morning, after some dummies on parachutes.', ai: [advance(start, [0, 150])] }),
      ],
      play: {
        who: 'The officers of the 726th and 916th Regiments', goal: { kind: 'hold', zone: [-20, 140, 30], t: 230 }, time: 232,
        task: 'Keep them off the bluff.',
        brief: 'You are few, and you have had four months to dig. Every gun here points along the sand and not out to sea, so that nobody can see the flash and nobody can walk between two of them. The sea is full of ships from one side of the world to the other. The first boats have let their ramps down.',
        tip: 'The valleys look after themselves. They will find the gap between the strongpoints in the end, because that is the only place where they are not being shot. Have somebody waiting there.',
        zone: [[-180, 50, 190, 170]],
        start: { r62: plan(hold(), 100, 100), m62: plan(hold(), 90, 90), p62: plan(hold()), r61: plan(hold()), m61: plan(hold()), r64: plan(hold()), m64: plan(hold()), gap: plan(hold(), 60, 100), mgp: plan(hold(), 40, 100) },
        best: { r62: plan(hold(), 30, 96, 16), m62: plan(hold(), 56, 86, 3), p62: plan(hold()), r61: plan(hold(start, [90, 100]), 150, 66, 12), m61: plan(hold(), 156, 56, 2), r64: plan(hold(start, [-70, 118]), -130, 100, 12), m64: plan(hold(), -96, 108, 2), gap: plan(hold(), -36, 119, 12), mgp: plan(hold(), -20, 118, 1) },
      },
    },
  ],
  numbers: 'About 1,100 men of the 16th Infantry in the first two waves here, against some 300 Germans in the strongpoints. On the whole beach the Americans lost at least 2,000 that day, and more than 3,000 by some counts.',
  after: 'For two hours nobody got off the sand. Then small groups who had landed in the wrong places started up the slope between the strongpoints, in single file, stepping where the man in front had stepped. Colonel Taylor told his men that two kinds of people were staying on this beach, the dead and those who were going to die. By nine they were coming down on the strongpoints from behind. The valleys were opened from the top.',
};

export const bastogne: Battle = {
  id: 'bastogne', name: 'Bastogne', date: '25 December 1944', day: [12, 25], year: 1944, place: 'Hemroulle, near Bastogne, Belgium', era: 'Second World War', men: 5,
  field: {
    size: 480, geo: [50.018, 5.685, 300, 4], relief: 0.45, biome: 'snow', sky: 'rose', hours: [7.6, 9.5], skies: [{ h: 7.6, sky: 'rose', k: 0.55 }, { h: 8.6, sky: 'rose' }], wind: 0.3, forest: 0.45, forestKind: ['snowpine', 'bare'], bushes: 1.5, rocks: 0.2,
    edits: [{ t: 'level', at: [0, 0], r: 230, k: 0.75 }, { t: 'ridge', pts: [[-200, -40], [0, -34], [200, -44]], w: 50, h: 4 }],
    paint: [
      { t: 'road', pts: [[-6, -240], [4, -100], [-10, 30], [10, 240]], w: 5 }, { t: 'road', pts: [[-240, -110], [-60, -104], [80, -108], [240, -100]], w: 5 }, ...houses('stone', [24, -124, 6, 7, 11, 4.6], [44, -132, -12, 7, 10, 4.6], [-20, -128, 80, 7, 11, 4.6], [-44, -122, 4, 7, 10, 4.6], [14, -146, 30, 7, 10, 4.6]), { t: 'house', at: [-30, -152], w: 7, l: 14, h: 5.2, rot: 8, style: 'church' },
      { t: 'wood', poly: [[70, -60], [150, -66], [156, 20], [76, 14]], n: 60, kind: 'snowpine' }, { t: 'wood', poly: [[-160, -30], [-90, -36], [-86, 40], [-164, 46]], n: 60, kind: 'snowpine' }, { t: 'wood', poly: [[-240, 170], [240, 176], [240, 240], [-240, 240]], n: 40, kind: 'snowpine' }, { t: 'trench', pts: [[-60, -56], [-40, -52], [-20, -56]], w: 1.6 }, { t: 'trench', pts: [[16, -54], [36, -50], [56, -54]], w: 1.6 }, { t: 'fence', pts: [[-80, 60], [0, 54], [70, 60]], style: 'post' }, ...props('haystack', [30, -90], [44, -94]), ...props('fire', [44, -134]), ...props('crates', [6, -118], [-8, -112]), shells(17, 16, [-150, -90, 150, 150]), ...props('wreck_sherman', [112, -112, 100]), ...props('wreck_pz4', [46, 112, 190]),
    ],
  },
  sides: [
    {
      name: '101st Airborne', short: 'Americans', color: '#2f5da8', flag: 'usa44', music: 'allies',
      units: [
        mine('a', '502nd Parachute, A Company', 'airborne', 44, -40, -56, 22), mine('b', '502nd Parachute, B Company', 'airborne', 44, 36, -54, 22), mine('c', '502nd Parachute, C Company', 'airborne', 44, 110, -40, 22, { note: 'They sang carols until midnight.' }), mine('g', '327th Glider Infantry', 'airborne', 44, -120, -40, 22), mine('t', 'Team SNAFU', 'gi', 60, 0, -110, 30, { note: 'Cooks, clerks and men who lost their units. The name stands for a complaint.' }), mine('mg', 'Machine guns', 'browning', 12, 0, -60, 4), mine('at', 'Tank destroyers and guns', 'usat', 15, 60, -80, 3), mine('hw', '463rd Parachute Artillery', 'howitzer', 10, -20, -170, 2, { note: 'They have been saving shells for exactly this.' }),
      ],
      play: {
        who: 'the 101st Airborne Division', goal: { kind: 'hold', zone: [0, -118, 40], t: 235 }, time: 237,
        task: 'Keep them out of Hemroulle.',
        brief: 'It is first light on Christmas Day and minus fifteen. You are surrounded, short of everything, and the general has answered a demand for surrender with one word: "Nuts." Eighteen white-painted tanks with infantry riding on the back are coming across the snow. If they pass this village they will have breakfast in Bastogne.',
        tip: 'Let the tanks through, then shoot at the men behind them. A tank on its own in a village does not last.',
        zone: [[-190, -190, 190, -24]],
        start: { a: plan(hold(), -40, -26), b: plan(hold(), 36, -26), c: plan(hold(), 160, -100), g: plan(hold(), -160, -100), t: plan(hold(), -130, -180), mg: plan(hold(), 130, -180), at: plan(hold(), 160, -180), hw: plan(hold(), 40, -180) },
        best: { a: plan(hold(), -40, -54, 22), b: plan(hold(), 36, -52, 22), c: plan(hold(), 90, -30, 22, 330), g: plan(hold(), -100, -24, 22, 40), t: plan(hold(), 0, -108, 30), mg: plan(hold(), 0, -58, 4), at: plan(hold(), 70, -90, 3, 330), hw: plan(hold(), -10, -176, 2) },
      },
    },
    {
      name: '15th Panzergrenadier Division', short: 'Germans', color: '#5f676a', flag: 'reich', music: 'axis',
      units: [
        theirs('p1', 'Panzer company, left', 'panzer4', 4, 40, 120, 4, advance(at(4))), theirs('p2', 'Panzer company, right', 'panzer4', 4, -40, 120, 4, advance(at(6))), theirs('p3', 'Panzer company, reserve', 'panzer4', 3, 0, 170, 3, advance(at(50))), theirs('g1', '115th Panzergrenadiers, 1st', 'wehrcoat', 70, 40, 130, 35, { note: 'Riding on the tanks until someone shoots at them.' }, advance(at(5))), theirs('g2', '115th Panzergrenadiers, 2nd', 'wehrcoat', 70, -44, 131, 35, advance(at(7))), theirs('v1', '77th Volksgrenadiers, left', 'volksgren', 70, 120, 120, 35, advance(at(10))), theirs('v2', '77th Volksgrenadiers, right', 'volksgren', 70, -120, 120, 35, advance(at(14))), theirs('v3', '77th Volksgrenadiers, reserve', 'volksgren', 60, 0, 190, 30, advance(at(60))),
      ],
      play: {
        who: 'Colonel Wolfgang Maucke', goal: { kind: 'take', zone: [0, -118, 40], t: 235 }, time: 237,
        task: 'Break into the village.',
        brief: 'You arrived last night, have never seen this ground in daylight, and asked for one more day. No. It has to be a Christmas present for someone in Berlin. Now the sun is coming up, the American planes will be next, and your tanks are standing on a white sheet.',
        tip: 'The woods on both sides are where the trouble will come from. Clear them before the tanks go past.',
        zone: [[-180, 80, 180, 220]],
        start: { p1: plan(hold()), p2: plan(hold()), p3: plan(hold()), g1: plan(hold()), g2: plan(hold()), v1: plan(hold()), v2: plan(hold()), v3: plan(hold()) },
        best: { p1: plan(advance(at(10), [20, -60], [0, -116]), 20, 96, 4), p2: plan(advance(at(10), [-20, -60], [0, -116]), -28, 96, 4), p3: plan(advance(at(14), [0, -60], [0, -116]), 0, 116, 3), g1: plan(advance(start, [30, -50], [0, -110]), 30, 84, 35), g2: plan(advance(start, [-30, -50], [0, -110]), -40, 84, 35), v1: plan(advance(start, [110, -20], [30, -110]), 110, 84, 35), v2: plan(advance(start, [-110, -10], [-30, -110]), -120, 84, 35), v3: plan(advance(at(12), [0, -50], [0, -112]), 0, 104, 30) },
      },
    },
  ],
  numbers: 'About 18 tanks and a regiment of infantry attacked. Not one of the tanks got back. Around 18,000 Americans were surrounded in Bastogne, by parts of seven German divisions.',
  after: 'The tanks broke through and split up. The paratroopers let them go by, shot the infantry off the backs and turned round. One group was finished off at the edge of Hemroulle by tank destroyers hidden behind a haystack, in time for breakfast. On the 26th Patton\'s first Sherman reached the town. The division has claimed ever since that it did not need rescuing.',
};

export const foxhill: Battle = {
  id: 'foxhill', name: 'Fox Hill', date: '28 November 1950', day: [11, 28], year: 1950, place: 'Toktong Pass, North Korea', era: 'Korean War', men: 1,
  field: {
    size: 360, geo: [40.394, 127.161, 330, 1.5], relief: 0.3, biome: 'snow', sky: 'moon', hours: [2.5, 7], skies: [{ h: 2.5, sky: 'moon', moon: [185, 38] }, { h: 5.3, sky: 'moon', moon: [240, 30] }, { h: 6.2, sky: 'moon', k: 2, low: 0.1, moon: [248, 26] }, { h: 7, sky: 'dawn', k: 0.6 }], haze: 1.6, wind: 0.5, forest: 0.12, forestKind: ['snowpine', 'bare'], bushes: 1.5, rocks: 2,
    edits: [{ t: 'level', at: [0, 0], r: 220, k: 0.8 }, { t: 'hill', at: [0, 2], r: 104, rz: 88, h: 24, flat: 0.34 }, { t: 'ridge', pts: [[0, 60], [8, 110], [4, 180]], w: 30, h: 13 }, { t: 'hill', at: [10, 178], r: 62, h: 22, flat: 0.1, crag: 0.5 }, { t: 'hill', at: [150, 120], r: 60, h: 18 }],
    paint: [
      { t: 'road', pts: [[-180, -112], [-60, -118], [40, -112], [180, -122]], w: 5 }, { t: 'trench', pts: [[-62, -26], [-60, 12], [-36, 40], [0, 50], [36, 40], [60, 12], [62, -26]], w: 1.1 }, ...houses('hut', [26, -130, 10, 5, 7, 2.4], [-10, -132, 80, 5, 7, 2.4]), { t: 'wood', poly: [[66, -96], [130, -90], [126, 10], [84, 20]], n: 40, kind: 'snowpine' }, { t: 'wood', poly: [[-150, -20], [-104, -30], [-96, 60], [-146, 70]], n: 26, kind: 'snowpine' },
      ...props('tent', [-16, -46, 10], [-4, -50, 90], [10, -46, 170]), ...props('crates', [22, -42], [-28, -38]), ...props('ammo', [4, -30], [-10, -26]), ...props('campfire', [-6, -40]), ...props('sacks', [-22, -30], [18, -28]), shells(23, 10, [-90, 20, 90, 150]),
    ],
  },
  sides: [
    {
      name: 'Fox Company, 7th Marines', short: 'Marines', color: '#5f7a3e', flag: 'usa44', music: 'marines',
      units: [
        mine('p3', '3rd Platoon', 'marine50', 54, 0, 46, 40, { note: 'They have the top of the hill and the saddle in front of it. The ground was frozen so hard that a foxhole took six hours.' }), mine('p2', '2nd Platoon', 'marine50', 48, 58, 2, 36, { face: 80 }), mine('p1', '1st Platoon', 'marine50', 48, -58, 2, 36, { face: 280 }), mine('hq', 'Headquarters and drivers', 'marine50', 34, 0, -28, 18, { leader: { name: 'William Barber', look: 'marine50' }, note: 'He took over the company three weeks ago and told them they looked like bums.' }),
        mine('mg1', 'Machine guns, right', 'browning50', 6, -30, 38, 2), mine('mg2', 'Machine guns, left', 'browning50', 6, 30, 38, 2), mine('mg3', 'Machine guns in reserve', 'browning50', 6, 4, -14, 2, { note: 'The oil freezes. They keep the guns going by firing a few rounds every half hour.' }), mine('mor', 'Mortars', 'mortar', 9, 0, -54, 3),
      ],
      play: {
        who: 'Captain William Barber', goal: { kind: 'hold', zone: [0, 8, 26], t: 230 }, time: 232,
        task: 'Hold the hill until daylight.',
        brief: 'Eight thousand Marines are up the road at a frozen lake, and this pass is their only way out. You have one company, on one hill, at thirty below zero. The morphine has to be kept in the medics\' mouths so that it does not freeze. It is seven minutes past two in the morning, and in the moonlight the saddle to the north looks as if it is moving.',
        tip: 'They come over the saddle first, and then from both sides. Bend the line round the hill like a horseshoe, and keep one platoon in hand for the place that breaks.',
        zone: [[-78, -76, 78, 58]],
        start: { p3: plan(hold(), 0, -50, 40), p2: plan(hold(), 60, -40, 30, 80), p1: plan(hold(), -60, -40, 30, 280), hq: plan(hold(), 0, -66, 18), mg1: plan(hold(), -30, -30, 2), mg2: plan(hold(), 30, -30, 2), mg3: plan(hold(), 0, -26, 2), mor: plan(hold(), 40, -66, 3) },
        best: { p3: plan(hold(), 0, 46, 44), p2: plan(hold(), 54, 14, 34, 60), p1: plan(hold(), -54, 14, 34, 300), hq: plan(hold(once('p3', 'breaks'), [0, 24]), 0, 6, 20), mg1: plan(hold(), -24, 42, 2), mg2: plan(hold(), 24, 42, 2), mg3: plan(hold(), 0, 36, 2), mor: plan(hold(), 0, -40, 3) },
      },
    },
    {
      name: '59th Division', short: 'Chinese', color: '#b03a2f', flag: 'china', music: 'china',
      units: [
        theirs('a1', 'First company, over the saddle', 'pva', 120, 1, 125, 24, { note: 'They have marched here at night for two weeks, in canvas shoes. Many already have frostbite.' }, charge(at(2))), theirs('a2', 'Assault company', 'pvasmg', 80, 42, 165, 20, charge(at(16))), theirs('b1', 'Company on the west slope', 'pva', 120, 150, 40, 24, { face: 265 }, charge(at(38))), theirs('b2', 'Company on the east slope', 'pva', 120, -156, 30, 24, { face: 95 }, charge(at(64))),
        theirs('a3', 'Second wave over the saddle', 'pva', 110, -37, 156, 22, charge(at(92))), theirs('c1', 'Reserve assault company', 'pvasmg', 80, 60, 150, 20, charge(at(118))), theirs('mg', 'Maxim guns on the rocky ridge', 'pvamaxim', 6, 14, 118, 2), theirs('c2', 'Last company', 'pva', 110, -80, 140, 22, charge(at(146))),
      ],
      play: {
        who: 'The officers of the 59th Division', goal: { kind: 'take', zone: [0, 8, 26], t: 220 }, time: 222,
        task: 'Take the hill and close the road.',
        brief: 'Nobody believed that 120,000 men could cross these mountains without being seen, and you did it by lying still under white sheets whenever a plane came over. Now the road south has to be cut, and one company of Americans is sitting on the place where you would cut it. You have no artillery and no radios below the regiment. You have bugles, and whistles, and seven hundred men.',
        tip: 'Their machine guns point at the saddle. If you only come over the saddle, they will stop you there. Come from three sides in the same minute.',
        zone: [[-170, 104, 170, 172], [120, -60, 172, 104], [-172, -60, -120, 104]],
        start: { a1: plan(charge()), a2: plan(charge(at(30))), b1: plan(charge(at(60))), b2: plan(charge(at(90))), a3: plan(charge(at(120))), c1: plan(hold()), c2: plan(hold()), mg: plan(hold()) },
        best: { a1: plan(charge(at(10)), 2, 116, 26), a2: plan(charge(at(14)), 4, 140, 20), b1: plan(charge(at(6)), 132, 30, 24, 265), b2: plan(charge(at(6)), -134, 26, 24, 95), a3: plan(charge(at(12)), -50, 124, 22), c1: plan(charge(at(20)), 60, 120, 20), c2: plan(charge(at(22)), -128, 80, 22, 110), mg: plan(hold(), 10, 112, 2) },
      },
    },
  ],
  numbers: 'About 240 men, Marines and a few Navy medics, against a force that grew to more than 1,400. They held for five nights. Eighty-two of them could still walk down.',
  after: 'The first night cost the company 74 men and the attackers around 450. Barber was shot in the leg and ran the rest of the battle from a stretcher. He was told he could leave and said that if he did, nobody would get out. On the sixth day a battalion that had climbed over the mountains in the dark reached him. The road stayed open, and the division came down it with its wounded and most of its trucks.',
};
