// the tunes each army marches to. the named ones are real and long out of copyright, the rest are simple phrases in a fitting scale.
export type Style = 'ancient' | 'tribe' | 'medieval' | 'pipes' | 'east' | 'mehter' | 'china' | 'japan' | 'steppe' | 'india' | 'mexica' | 'lakota' | 'zulu' | 'ethiopia' | 'rus' | 'trumpets' | 'fife' | 'band' | 'modern' | 'grim';
// abc = notes in abc notation, unit = beats per letter, bpm in the same beats, up = semitones, end = where the closing phrase starts, in letters
export interface Tune { style: Style; abc: string; key: string; unit: number; bpm: number; up?: number; end: number; bar: number }
const t = (style: Style, key: string, unit: number, bpm: number, bar: number, end: number, abc: string, up = 0): Tune => ({ style, key, unit, bpm, bar, end, abc, up });
export const TUNES: Record<string, Tune> = {
  // the seikilos epitaph, the oldest complete song we have
  greek: t('ancient', 'D', 0.5, 75, 6, 36, 'A e2 e3|c d e d3|c2 d e d c|B A2 B G2|A c e d c d|c A2 B G2|A c B d e c|A A2 A F E'),
  rome: t('ancient', 'C', 0.5, 88, 8, 40, 'D4 A4|G2 F2 E2 C2|D4 A4|c2 B2 A4|d4 A2 c2|B2 G2 A2 F2|E2 F2 E2 C2|D8'),
  tribe: t('tribe', 'C', 0.5, 96, 8, 40, 'A,2 A,2 C2 A,2|D2 C2 A,4|A,2 A,2 E2 D2|C2 D2 E4|G2 E2 D2 C2|D2 E2 C2 A,2|G,2 A,2 C2 G,2|A,8'),
  persia: t('east', 'HijD', 0.5, 92, 8, 40, 'D4 E D z2|F2 G2 A4|B2 A G F2 E2|D8|A4 B A G2|F2 G A G F E2|F2 E D C2 E2|D8'),
  saracen: t('east', 'HijD', 0.5, 112, 8, 40, 'A2 A B A2 G2|F2 G2 A4|c2 B A G2 F2|G4 A4|A2 A B A2 G2|F2 G2 A2 F2|E2 F G F2 E2|D8'),
  ottoman: t('mehter', 'C', 0.5, 92, 8, 40, 'A2 A2 A2 B2|c2 B2 A4|c2 c2 c2 d2|e2 d2 c4|e2 e2 d2 c2|B2 c2 d2 B2|c2 B2 A2 G2|A8'),
  // l'homme arme, 1400s
  medieval: t('medieval', 'F', 1, 158, 3, 15, 'G2 G|c2 c|B A2|G3|d d G|z d d|d c2|B A2|G3|d d d|G3|z3'),
  scots: t('pipes', 'D', 0.5, 90, 8, 40, 'e4 d =c B2|A2 B c d4|e2 f e d2 c2|B4 A4|a4 =g e d2|e2 d B =G4|A2 B d e2 d2|A8'),
  // the white cockade
  cockade: t('pipes', 'G', 0.5, 124, 4, 17, 'G/A/|BB BA/G/|dB Bg/e/|dB c/B/A/G/|BA AG/A/|BB c/B/A/G/|Bd g>a|b/a/g/f/ e/f/g/e/|dB B'),
  rus: t('rus', 'F', 0.5, 84, 8, 40, 'A2 A2 G2 F2|E2 F2 G4|F2 G2 A2 F2|E2 D2 D4|d2 c2 B2 A2|G2 A2 B4|A2 G2 F2 E2|D8'),
  china: t('china', 'G', 0.5, 100, 8, 40, 'd4 e d B2|A2 B d B4|G2 A B A2 G2|E8|d2 e g e2 d2|B2 d e d4|B2 A G A2 B2|G8'),
  japan: t('japan', 'InD', 0.5, 66, 8, 40, 'A6 B A|G4 A4|D6 E2|D8|A4 d4|B2 A2 G4|A2 G2 E4|D8'),
  steppe: t('steppe', 'C', 0.5, 138, 8, 40, 'A2 A c d2 c A|G2 A2 E4|A2 A c d2 e d|c2 d2 A4|e2 e d c2 A2|d2 c A G2 E2|G2 A c A2 G2|A8'),
  india: t('india', 'BhaD', 0.5, 96, 8, 40, 'D2 E2 F4|G2 F2 E4|F2 G2 A4|B2 A2 G4|A2 B2 d4|c2 B2 A2 G2|F2 G2 F2 E2|D8'),
  mexica: t('mexica', 'G', 0.5, 108, 6, 30, 'd3 B3|A2 B d3|e3 d2 B|A6|B2 d e3|d2 B A3|G2 A B2 A|G6'),
  lakota: t('lakota', 'C', 0.5, 84, 8, 40, 'e4 g2 a2|g2 e2 d4|e2 d2 c2 A2|c8|d4 e2 g2|e2 d2 c4|A2 c2 d2 c2|A8'),
  zulu: t('zulu', 'C', 0.5, 88, 8, 40, 'G4 E2 D2|C4 z4|E4 D2 C2|A,4 z4|G4 E2 D2|C2 D2 E4|D2 C2 A,2 G,2|C8'),
  ethiopia: t('ethiopia', 'C', 0.5, 126, 6, 30, 'G2 A c3|A2 G E3|D2 E G2 E|D3 C3|G2 A c2 d|e2 d c3|A2 G E2 D|C6'),
  trumpets: t('trumpets', 'C', 0.5, 108, 8, 32, 'c2 c>c c2 G2|c2 e>d c2 z2|e2 e>e e2 c2|e2 g>f e2 z2|g2 g>g e2 c2|d2 d>e d2 G2|c2 e>d c2 G2|c6 z2'),
  // the british grenadiers
  grenadiers: t('fife', 'G', 0.5, 112, 8, 66, 'D2|G2 D2 G2 A2|B4 A2 B>c|d2 G2 BA GF|G6 ee|d3 e d2 c2|B3 c d2 d2|e2 e2 dc BA|G4 F2 DD|G2 D2 G2 A2|B4 A2 B>c|d2 G2 BA GF|G6'),
  // yankee doodle
  yankee: t('fife', 'G', 0.5, 116, 4, 48, 'GG AB|GB AD|GG AB|G2 F2|GG AB|cB AG|FD EF|G2 G2|E3/2F/ ED|EF G2|D3/2E/ DC|B,2 D2|E3/2F/ ED|EF GE|DG FA|G2 G2'),
  // la marseillaise
  marseillaise: t('band', 'Bb', 0.25, 108, 16, 193, 'FF3F|B4B4c4c4|f6d2B2zBd3B|G4e8c3A|B8z4B3c|d4d4d4e3d|d4c4z4c3d|e4e4e4f3e|d8z4F4|B8z4B4|d8z8|e8f4g4|c12g3f|f8-f3de3c|B8'),
  // hohenfriedberger march, 1745
  prussia: t('band', 'C', 0.25, 104, 16, 68, 'G4|c4c3cc4d4|e3dc3Bc4G4|A4A3AA3Bc3A|G3FE3FG8|A4A3AA3Bc2A2|G2EGc2Gce4e2g2|f2e2d2c2d3cd3e|c8'),
  // prinz eugen, 1719
  austria: t('fife', 'G', 0.5, 104, 5, 44, 'DD|G2 G2 GA|B B3 GA|B2 d2|dc cB|AG ABcB|A4|dc|B2 d2|ed cB AG|A2 c2|dc BA GG|G2 B2 AA|G4'),
  // god save the tsar, 1833
  tsar: t('band', 'F', 1, 92, 4, 20, 'c2 d d|c>A F2|f2 e d|c2 d2|B2 c c|A2 A =B|c2 =B2|A4'),
  // battle hymn of the republic
  union: t('band', 'C', 0.25, 92, 16, 89, 'G|G3GG3FE3Gc3d|e3ee3dc4c3c|A3AA3Bc3cB3A|G3AG3EG4G3G|G3GG3FE3Gc3d|e3ee3dc4c4|d4d4c4B4|c8'),
  // dixie
  dixie: t('fife', 'C', 0.25, 104, 8, 88, 'GE|C2C2CDEF|G2G2G2E2|A2A2A3G|A3GABcd|e6cG|c6GE|G6DE|C6E2|D6A2|G2E2c3e|d2c4E2|C6E2|D6A2|G2E2e3c|d2c4'),
  // garryowen
  garryowen: t('fife', 'D', 0.5, 168, 6, 74, 'dc|BAG FED|FGF Fdc|BAG FED|EFE Edc|BAG FED|FGF F2 G|ABc dAF|EFE E3|A2F A2F|A2F Adc|B2G B2G|B2G B2c|d2e f2e|dcB AFG|ABc dAF|EFE D2'),
  // men of harlech
  harlech: t('fife', 'Bb', 0.5, 104, 8, 64, 'B>AGA BcdB|edcB AGAF|B>AGA Bcdf|d2 c>B B4|c>BA>B cc z2|f>ed>e ff z2|e>gf>f e>ed>d|c3/2e/4d/4cB AGAF|B>AGA Bcdf|d>ec>B B4'),
  // waltzing matilda
  matilda: t('band', 'F', 0.5, 104, 8, 56, 'A>A AA G2 G2|F2 AF DE F2|C2 F>A c2 cc|cc c2 c z z2|c2 c>c c2 A2|f2 f>e d2 c2|A2 AA G2 G2|FG AF DE F2|C2 F>A c2 BA|G2 GG F4'),
  // old hundredth, 1551, the psalm every english congregation knew
  psalm: t('band', 'G', 0.5, 104, 8, 72, 'G4 G2 F2|E2 D2 G4|A4 B4|B4 B2 B2|A2 G2 c4|B4 A4|G4 A2 B2|A2 G2 E4|F4 G4|d4 B4|G4 A2 c2|B4 A4|G8'),
  // when the king enjoys his own again, 1640s
  cavalier: t('fife', 'D', 0.5, 160, 8, 96, 'A2 A2|d2 d2 ef ga|f2 ef g2 B2|c2 d2 e3 d|d2 A2 A2 A2|d2 d2 ef ga|f2 ef g2 B2|c2 d2 e4-|e2 e2 e2 cd|e3 f ed cd|e3 f ed cd|e2 f2 B3 A|A2 A2 a2 ag|f2 ed ef ga|f2 ef g2 B2|c2 d2 e3 d|d8'),
  // marcha granadera, 1761
  realista: t('fife', 'Bb', 0.25, 84, 16, 160, 'B4F4d4B2f2|e2d2c2B2B2A2G2F2|B4c4d6f2|e2d2c2B2f4z3F/3G/3A/3|B4F4d4B2f2|e2d2c2B2B2A2G2F2|B4c4d6f2|e2d2c2B2f8|f4d3fe4c3e|d4B3dc2F2G2A2|B4c4d3ef2e2|d4c4B8'),
  // the argentine anthem as blas parera wrote it in 1813
  andes: t('band', 'Eb', 0.25, 112, 16, 161, 'Bc3d|e4e2g2f2e2d2c2|B6G2E4a3g|f4f3ad4d3f|e4E3EE4E3F|G4G3GG2B2=A2c2|B4b3bb4B3d|c4c3e=A4=A3c|B4b3bb4Bc2d|e4z2b2c\'2b2a2g2|f4f4f4B3B|e4e2d2c2B2A2G2|=e4f4z4A2c2|B4e2g2g2f2e2d2|e4E4E8', -3),
  // el deguello, the mexican bugle call for no quarter
  deguello: t('trumpets', 'Bb', 0.25, 100, 8, 152, 'B2F3/2F/F2F3/2F/|B2F3/2F/F2F3/2F/|B2F3/2F/F2F3/2F/|B4z2B,3/2B,/|B,2B,3/2B,/B,2B,3/2B,/|F,6(3B,2D2F2|B2F3/2F/F2F3/2F/|B2F3/2F/F2F3/2F/|D2F3/2F/F2F3/2F/|B,4(3B,2B,2B,2|B,4(3B,2B,2B,2|B,3F,B,3F,|F,8|B,2B,DB,2B,D|B,2B,DB,2DF|D2DFD2DF|D2FBF2FB|F2FBF4|B2F2F2FFF2F2|B2F2F2FFF2F2|B2F2F2B2F2F2|B2F2F8|F,8', 9),
  // the marines' hymn, to offenbach's tune of 1867
  marines: t('band', 'Eb', 0.5, 124, 8, 96, 'EG|B2 B2 B2 B2|B3 e B2 GA|B2 B2 AF3|E6 EG|B2 B2 B2 B2|B3 e B2 GA|B2 B2 A2 F2|E6 ed|c2 A2 c2 A2|B3 c B2 ed|c2 A2 ce3|B6 EG|B2 B2 B2 B2|B3 e B2 GA|B2 B2 A2 F2|E8'),
  // battotai, 1885, the japanese army march
  battotai: t('band', 'C', 0.5, 128, 4, 96, 'A, E E2|E2 E2|F F D F|E3 z|D B,2 D|E E E E|B,2 C>B,|A,2 z2|c c B A|G>G G2|A A G F|E3 z|A, B, C D|E E E2|A A ^G A|B3 z|^c2 B>A|A A A A|^F ^F A A|^c3 z|A A ^G>A|^F2 ^G A|B>B B B|B3 z|^c ^c B A|A A A2|^F ^F d d|^c3 z|B2 ^c d|e ^c A d|^c2 B>^c|A4', 3),
  allies: t('modern', 'F', 0.5, 76, 8, 32, 'D4 F2 A2|G4 F4|E4 G2 B2|A8|d4 c2 A2|B4 G4|A2 G2 F2 E2|D8'),
  axis: t('grim', 'Eb', 0.5, 72, 8, 32, 'C4 E2 D2|C4 G,4|A,4 C2 =B,2|C8|G4 F2 E2|D4 E4|F2 E2 D2 =B,2|C8'),
};
const LET: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const KEY: Record<string, Record<string, number>> = { C: {}, G: { F: 1 }, D: { F: 1, C: 1 }, F: { B: -1 }, Bb: { B: -1, E: -1 }, Eb: { B: -1, E: -1, A: -1 }, HijD: { E: -1, F: 1, B: -1 }, BhaD: { E: -1, F: 1, B: -1, C: 1 }, InD: { E: -1, B: -1 } };
export interface Note { t: number; d: number; m: number }
// read abc notation into notes with times counted in letters
export function read(src: string, key: string, up = 0): { notes: Note[]; len: number } {
  const K = KEY[key], o: Note[] = []; let t = 0, tie = false, brk = 0, i = 0, tri = 0; const re = /([\^_=]?)([A-Ga-gz])([,']*)(\d*)(\/?)(\d*)(-?)|\(3|[><]/y; let last = -1;
  while (i < src.length) {
    re.lastIndex = i; const m = re.exec(src); if (!m) { i++; continue; } i = re.lastIndex; if (m[0] === '(3') { tri = 3; continue; }
    if (m[0] === '>' || m[0] === '<') { const n = o[last]; if (n) { const e = m[0] === '>' ? n.d / 2 : -n.d / 2; n.d += e; t += e; brk = -e; } continue; }
    let d = (m[4] ? +m[4] : 1) / (m[5] ? (m[6] ? +m[6] : 2) : 1); if (tri) { d *= 2 / 3; tri--; } if (brk) { d += brk; brk = 0; }
    if (m[2] !== 'z') { const L = m[2].toUpperCase(), ac = m[1] ? { '^': 1, _: -1, '=': 0 }[m[1]]! : (K[L] ?? 0), oc = (m[2] === L ? 0 : 12) + [...m[3]].reduce((a, c) => a + (c === ',' ? -12 : 12), 0), n = 60 + LET[L] + ac + oc + up; if (tie && last >= 0 && o[last].m === n) o[last].d += d; else { o.push({ t, d, m: n }); last = o.length - 1; } } else last = -1; tie = !!m[7]; t += d;
  } return { notes: o, len: t };
}
