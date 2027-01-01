// face-trumps.js — the twenty-two pictures of the Major Arcana, each the old tarot subject told
// with Egypt's own gods and signs: Thoth for the Magician, Isis for the High Priestess, Ma'at
// with her feather for Justice, Anubis at the bier for Death. Every picture fills the card's
// window (x 11 to 109, y 28 to 166) and stands on a ground line. New drawings, not copies of any deck.
import { KIT, person, PARTS, PIP } from './face-kit.js';

const { INK, PAPER, SAND, LAPIS, FAIENCE, MALACHITE, CARNELIAN, GOLD, WHITE, NIGHT, TAWNY, SKM, f, g, sh, ln, dbl, circ, star } = KIT;
const DUNE = '#d9b56e', STONE = '#e3c684', DUSK = '#f0caa0', DAY = '#d3e5e6', WOOD = '#8a5a2b';
const box = fill => `<rect x="11" y="28" width="98" height="138" fill="${fill}" stroke="none"/>`;
const land = (y = 152, fill = DUNE) => `<rect x="11" y="${y}" width="98" height="${166 - y}" fill="${fill}" stroke="none"/>` + ln(`M11 ${y}H109`, 1);
const water = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${FAIENCE}" stroke="none"/>` + ln(Array.from({ length: Math.floor(h / 3.4) }, (_, i) => `M${x} ${f(y + 2.6 + i * 3.4)}${'l3 -1.600l3 1.600'.repeat(Math.ceil(w / 6))}`).join(''), .6, PAPER) + ln(`M${x} ${y}h${w}`, .8);
const stars = pts => `<g stroke="none">${pts.map(([x, y, r = 2.6]) => star(x, y, r, GOLD)).join('')}</g>`;
const at = (x, y, s, body) => g(body, x, y, s);
const sun = (x, y, r = 9) => circ(x, y, r, CARNELIAN) + circ(x, y, f(r * .62), GOLD);
const plant = (x, y, h = 10, s = .9) => ln(`M${x} ${y}v${-h}`, 1.1, MALACHITE) + g(PARTS.lotus(), x, y - h, s);

// ---- furniture and beasts the trumps share ----
const column = (x, top, base, c = STONE, cap = MALACHITE) => sh(`M${x - 4} ${top + 11}H${x + 4}V${base - 4}H${x - 4}Z`, c) + ln(`M${x - 4} ${top + 14}h8M${x - 4} ${top + 17}h8M${x - 4} ${top + 20}h8`, .6) + sh(`M${x - 4} ${top + 11}C${x - 5.5} ${top + 6} ${x - 8} ${top + 3} ${x - 8.5} ${top}H${x + 8.5}C${x + 8} ${top + 3} ${x + 5.5} ${top + 6} ${x + 4} ${top + 11}Z`, cap) + ln(`M${x} ${top}V${top + 11}M${x - 4.5} ${top}L${x - 2} ${top + 11}M${x + 4.5} ${top}L${x + 2} ${top + 11}`, .45) + sh(`M${x - 6} ${base - 4}h12v4h-12z`, c);
const djed = (x, base, top) => dbl(`M${x} ${base}V${top + 11}`, 2, GOLD, 1.1) + [GOLD, LAPIS, CARNELIAN, MALACHITE].map((c, i) => sh(`M${x - 5} ${top + i * 2.8}h10v2h-10z`, c)).join('');
const scales = (x, y, s = 1) => g(ln('M0 -4V0M-14 0H14M-14 0L-18 11M-14 0L-10 11M14 0L10 11M14 0L18 11', .7) + sh('M-19 11H-9Q-14 15.500 -19 11Z', GOLD) + sh('M9 11H19Q14 15.500 9 11Z', GOLD) + sh('M-15.600 10.500C-17.500 8 -16 5.500 -14 5.500C-12 5.500 -10.500 8 -12.400 10.500Z', CARNELIAN) + sh('M14 10.500C12 8 12.500 4.500 14.500 3C16 5 16 8 14 10.500Z', WHITE) + circ(0, 0, 1.3, GOLD), x, y, s);
const plume = () => sh('M0 0C-5 -7 -4 -16 0 -19C4.500 -16 5 -7 0 0Z', WHITE) + ln('M0 0V-19M0 -5L3 -8M0 -10L3 -13M0 -5L-3 -8M0 -10L-3 -13', .45);
const vase = (c = GOLD) => sh('M-2.500 0C-4.200 -4 -3.800 -9 -2 -11.500L-2.800 -14H2.800L2 -11.500C3.800 -9 4.200 -4 2.500 0Z', c) + ln('M-3.600 -6H3.600', .5);
const lion = () => ln('M-22 -17C-28 -16 -30 -24 -26 -28', 1.8) + circ(-26, -28.5, 1.8, '#9a6a24') + dbl('M-17 -11L-18.500 -4.500L-16.500 -1.500h3', 3.4, TAWNY) + dbl('M8 -10L7 -1.500h3', 3.4, TAWNY)
  + sh('M-22 -18C-18 -23 -6 -22 2 -22C6 -26 12 -29 17 -27.500C21 -26.500 24 -22.500 24.500 -18.500C25.500 -16.500 25.500 -14 23.500 -13.200L19.500 -12.500C17 -10 14 -9 11 -9.500C8 -8 -10 -8 -16 -9C-21 -10 -23 -14 -22 -18Z', TAWNY)
  + sh('M2.500 -22.500C6 -27.500 12.500 -30 17.500 -28C14.500 -24 14 -18 15.500 -13C13 -10 9 -9 6 -10C3 -14 1.500 -19 2.500 -22.500Z', '#a9722a') + dbl('M-12 -10L-11 -1.500h3', 3.4, TAWNY) + dbl('M12.500 -10L13.500 -4.500L13 -1.500h3', 3.4, TAWNY)
  + circ(19.6, -22, .8, INK, ' stroke="none"') + ln('M24.500 -18.500L22.500 -18M23.500 -14.500Q21.500 -14.800 20.500 -16.500', .6) + circ(15.4, -27.2, 1.6, TAWNY);
const lionSat = () => ln('M-13 -1.200C-19.500 -1.200 -21.500 -7.500 -18 -11.500', 1.8) + circ(-17.6, -12.4, 1.8, '#9a6a24')
  + sh('M-13 0C-17 -9 -14 -19 -7 -23L-3 -30C-2 -37 4 -41 10 -39.500C15 -38.500 18 -34.500 18.500 -30.500C19.500 -28.500 19.500 -26 17.500 -25.200L13.500 -24.500C12.500 -22 11 -20.500 9.500 -19.500L10 -8L11.500 0H5.500L5 -9L2 -3L3 0Z', TAWNY)
  + sh('M-3 -30C-2 -37 4 -41 10 -39.500C7 -36 7 -30 9 -25C8 -21 5 -18.500 1 -19C-3 -22 -4 -26 -3 -30Z', '#a9722a') + ln('M5 -9L5.500 -2M-7 -23C-9 -16 -8 -8 -4 -3', .6)
  + circ(13.4, -34, .8, INK, ' stroke="none"') + ln('M18.500 -30.500L16.500 -30M17.500 -26.500Q15.500 -26.800 14.500 -28.500', .6) + circ(8.6, -39.4, 1.6, TAWNY);
const canopic = (kind, flip) => sh('M-5 0C-6.500 -6 -6 -12 -4 -15H4C6 -12 6.500 -6 5 0Z', '#efe6cf') + ln('M-5.600 -6H5.600M-5.400 -9H5.400', .5, LAPIS) + g(PARTS.head(kind, SKM, 'short'), flip ? .5 : -.5, -24.9, .5, flip);
const dog = (c = WHITE) => ln('M-10 -9.500C-14.500 -10.500 -15 -15.500 -11.500 -16', 1.4) + sh('M-10 -9.500C-7 -11.500 2 -11.500 6 -11L8.500 -15.500L9.500 -20L11.500 -16C13.500 -16 16.500 -14.500 18 -13L17.500 -11.400L12.800 -10.800C12.300 -7.800 10.500 -6.200 8.500 -5.800L9.200 0H7L6 -5C2 -4.500 -3 -4.500 -6 -5L-7 0H-9.200L-9.200 -6C-10.800 -7 -11 -8.500 -10 -9.500Z', c) + circ(13.2, -13.8, .6, INK, ' stroke="none"') + ln('M7.500 -10.500L10.500 -9', 1.2, CARNELIAN);
const jackal = (c = INK) => ln('M-8 -.8C-13.500 -.8 -15.500 -5.500 -13 -9.500', 2.2) + sh('M-8 0C-11 -6 -9 -13 -4 -15L0 -22L-1.500 -31L1.800 -26.500L3.800 -33L5.800 -25.500C8.500 -25.500 12 -27.500 15 -30L15 -27.400L9.500 -21.500L7.800 -15L8.200 -8L9.200 0H5.200L4.200 -8L1.500 -3L2.500 0Z', c) + circ(5.6, -24.2, .7, c === INK ? GOLD : INK, ' stroke="none"');
const scarab = (c = LAPIS) => ln('M-5 -5L-9.500 -9.500M-6 0H-10.500M-5 5L-9 9.500M5 -5L9.500 -9.500M6 0H10.500M5 5L9 9.500', .9) + `<ellipse cx="0" cy="1" rx="6" ry="8" fill="${c}"/>` + sh('M-3.800 -6C-2.500 -10.500 2.500 -10.500 3.800 -6Z', INK) + ln('M-5.600 -2.500H5.600M0 -2.500V9', .6, GOLD);
const tower = () => sh('M-8 0L-6 -26H6L8 0Z', STONE) + sh('M-7.500 -29.500H7.500L6 -26H-6Z', STONE) + sh('M-2 0V-7H2V0Z', INK) + ln('M-6.800 -9H6.800M-6.400 -18H6.400', .5) + sh('M-1.200 -21h2.400v3.500h-2.400z', INK);
const sphinx = () => ln('M-17 -2C-23 -4 -22 -12 -17 -11', 1.6) + sh('M-18 0C-18.500 -8 -12 -11.500 -3 -11.500H3L5.500 -14V-6.500H19V0Z', TAWNY) + ln('M5.500 -6.500V0M-8 0C-8 -4 -5 -6 -1 -6', .6) + g(PARTS.head('human', SKM, 'nemes'), 4.5, -31.5, .92);
const falcon = () => sh('M-3 0C-5.500 -5 -4.500 -11.500 -1 -14.500C2 -16 5 -14.500 5.500 -12L7.800 -10.800L5.600 -9.600C5.400 -5 3.800 -2 2 0Z', WHITE) + sh('M-3 0C-5.500 -5 -4.500 -11.500 -1 -14.500C-1.200 -8 0 -3 1.200 0Z', LAPIS) + circ(2.6, -11.8, .7, INK, ' stroke="none"') + ln('M-1 0V2.500M1 0V2.500', .7);
const ibis = () => sh('M-5 -2C-5 -7 2 -8.500 5 -5.500C6 -3.500 4 -1 0 -.5C-3 -.2 -5 -.8 -5 -2Z', WHITE) + sh('M-5 -2L-9.500 -3.500L-5 -5Z', INK) + ln('M4 -6C6 -9 6.500 -11 6 -12.500', 1.8) + circ(6.2, -13.5, 1.6, INK) + ln('M7.500 -13.500C10 -13 11.500 -11 12 -8.500', 1) + ln('M-1 -.5V3M2 -.8V3', .6);
const wing = () => sh('M-10 21C-26 18 -38 34 -36 62C-35 76 -30 86 -24 92C-22 78 -16 62 -7 50Z', GOLD) + sh('M-10 21C-26 18 -38 34 -36 62C-30 46 -22 36 -9 32Z', LAPIS) + ln('M-31 56L-27 80M-26 50L-21 72M-21 45L-15 64M-16 41L-11 56', .5);
const coffin = (x, y, w, h, c) => sh(`M${x} ${y}h${w}v${h}h${-w}z`, c) + ln(`M${x} ${y + 4}h${w}M${x + w / 2} ${y + 4}v${h - 4}`, .6) + ln(`M${x} ${y}h${w}`, 1.2);
const jar = (x, c) => g(sh('M-3.500 0V-8C-3.500 -10.500 3.500 -10.500 3.500 -8V0Z', WHITE) + circ(0, -12.4, 2.7, c), x, 152);

// ---- the pictures ----
export const TRUMPS = {
  'the-fool': () => box(DAY) + sun(30, 48) + sh('M11 150C30 136 52 140 76 150Z', '#e9d7a2') + sh('M11 150H76L80.500 154L84 166H11Z', DUNE)
    + g(dog(), 25, 148, .95, false, -16)
    + g(person({ hair: 'sidelock', armF: [[18, 26], [23, 15]], armB: [[-16, 30], [-8, 23]], sash: MALACHITE, itemsB: dbl('M-4 26L-29 7', 1.4, WOOD) + circ(-31, 5.5, 5.2, WHITE) + ln('M-27.500 9L-34 2.500', .7, CARNELIAN), items: ln('M23 15V9', 1, MALACHITE) + g(PARTS.lotus(), 23, 9, .7) }), 54, 150, 1.02),

  'the-magician': () => box(SAND) + g(PARTS.wingedDisc(), 60, 41, .95) + land() + plant(19, 152, 9, .8)
    + sh('M70 121H106V124.500H70Z', GOLD) + dbl('M74.500 125.500V151', 2, GOLD) + dbl('M101.500 125.500V151', 2, GOLD) + ln('M74.500 139H101.500', 1)
    + at(76.5, 112.2, .42, PIP.wands()) + at(84.5, 114.4, .42, PIP.cups()) + at(93, 112.3, .42, PIP.swords()) + at(101, 115.4, .42, PIP.pentacles())
    + g(person({ head: 'ibis', crown: 'moon', armF: 'high', armB: 'down', sash: LAPIS, items: PARTS.ankh(25, 2.5, .8) + sh('M-16.500 41h6.500v9.500h-6.500z', WHITE) + circ(-14.6, 44, .8, INK) + circ(-12, 44, .8, CARNELIAN) }), 42, 152, 1.02),

  'the-high-priestess': () => box(NIGHT) + stars([[36, 44], [60, 40, 2.2], [84, 44], [44, 60, 2], [76, 62, 2], [34, 82, 2.2], [88, 84, 2.2], [40, 106, 2], [82, 112, 2]]) + land(152, STONE)
    + column(21, 40, 152, '#3a3230', LAPIS) + column(99, 40, 152, WHITE, FAIENCE)
    + g(PARTS.throne(LAPIS), 54, 148, 1.08) + g(person({ sex: 'f', pose: 'sit', crown: 'throne', armF: 'low', armB: 'chest', sash: LAPIS, items: sh('M17.500 63.500h10v5h-10z', WHITE) + ln('M17.500 63.500v5M27.500 63.500v5', 1.4, GOLD) + PARTS.ankh(-3, 50, .55) }), 54, 148, 1.08)
    + sh('M78 143A7.500 7.500 0 0 0 93 143A8.500 10.500 0 0 1 78 143Z', GOLD),

  'the-empress': () => box('#dfe8c4') + sun(90, 46, 7) + land(152, '#a9c48a') + water(11, 158, 98, 8)
    + g(PARTS.papyrus(), 19, 152, 1.3) + g(PARTS.papyrus(), 28, 152, .95) + g(PARTS.papyrus(), 101, 152, 1.25) + g(PARTS.papyrus(), 93, 152, .85)
    + g(PARTS.throne(MALACHITE), 52, 148, 1.08) + g(person({ sex: 'f', pose: 'sit', crown: 'horns', armF: 'fwd', armB: 'lap', sash: CARNELIAN, items: dbl('M25 100V38', 1.3, MALACHITE, 1) + g(PARTS.umbel(), 25, 39, 1) + PARTS.ankh(6.5, 66, .6) }), 52, 148, 1.08),

  'the-emperor': () => box(DUSK) + PARTS.cornice() + g(PARTS.pyramids(), 84, 152, 1.1) + land()
    + g(PARTS.throne(CARNELIAN), 56, 148, 1.1) + dbl('M22 152V92', 1.4, GOLD, 1.1) + sh('M17 90h10v2.500h-10z', GOLD) + g(falcon(), 21.5, 87.5, 1.25)
    + g(person({ pose: 'sit', hair: 'bald', crown: 'double', beard: true, armF: 'fwd', armB: 'chest', sash: CARNELIAN, items: PARTS.was(25, 100, 78, GOLD) + PARTS.flail(-3, 53) }), 56, 148, 1.1),

  'the-hierophant': () => box(SAND) + PARTS.cornice() + land() + column(19, 40, 152, STONE, LAPIS) + column(101, 40, 152, STONE, LAPIS)
    + g(person({ hair: 'bald', dress: 'robe', pelt: true, armF: 'fwd', armB: 'high', sash: GOLD, items: djed(25, 100, 12) }), 44, 152, 1.04)
    + g(person({ armF: 'up', armB: 'high', sash: LAPIS }), 80, 152, .55, true) + g(person({ sex: 'f', armF: 'up', armB: 'high', sash: CARNELIAN }), 93, 152, .55, true),

  'the-lovers': () => box(DAY) + ln('M60 50L42 86M60 50V90M60 50L78 86', .7, GOLD) + g(PARTS.wingedDisc(), 60, 46, 1.25) + land(152, '#b9cf94')
    + g(PARTS.papyrus(), 17, 152, 1.1) + g(PARTS.papyrus(), 103, 152, 1.1) + plant(60, 152, 13, .95)
    + g(person({ armF: 'fwd', armB: 'down', sash: CARNELIAN }), 36, 152, 1) + g(person({ sex: 'f', armF: 'fwd', armB: 'down', sash: LAPIS }), 84, 152, 1, true),

  'the-chariot': () => box(DAY) + `<rect x="11" y="28" width="98" height="12" fill="${NIGHT}" stroke="none"/>` + stars(Array.from({ length: 9 }, (_, i) => [17 + i * 10.75, 34, 2.4])) + ln('M11 40H109', .8) + land()
    + g(PARTS.horse('#3f332d', CARNELIAN), 75, 150, 1.02) + g(PARTS.horse(WHITE, LAPIS), 71, 152, 1.02)
    + ln('M50.500 78L103 116', .5) + g(person({ hair: 'bald', crown: 'blue', armF: 'fwd', armB: 'rein', sash: LAPIS, collar: GOLD }), 31, 134, .78)
    + ln('M40 130L56 127', 1.8) + sh('M19 135C19 121 26.500 114 41 112.500L43.500 135Z', GOLD) + ln('M24 131C25 122 30 117.500 39 116.500', .6) + g(PARTS.ankh(0, 0, .5, LAPIS), 34, 125)
    + `<circle cx="30" cy="140.500" r="11" fill="${PAPER}" stroke-width="3.400"/><circle cx="30" cy="140.500" r="11" fill="none" stroke="${GOLD}" stroke-width="2"/>` + ln('M30 129.500V151.500M19 140.500H41M22.200 132.700L37.800 148.300M37.800 132.700L22.200 148.300', .8) + circ(30, 140.5, 2.4, CARNELIAN),

  'strength': () => { const woman = { sex: 'f', crown: 'lotus', armF: [[17, 33], [30, 45]], armB: 'down', sash: CARNELIAN }; return box(DUSK) + sun(93, 46, 8) + sh('M11 152C28 140 46 142 62 148C80 140 96 142 109 150V152Z', '#e9cf98') + land()
    + g(person(woman), 47, 152, 1.04) + g(lionSat(), 74, 152, 1.38) + g(person({ ...woman, part: 'arms' }), 47, 152, 1.04); },

  'the-hermit': () => box(NIGHT) + stars([[22, 40], [40, 52, 2], [98, 44], [84, 62, 2], [26, 78, 2.2], [100, 86, 2], [50, 36, 1.8]]) + sh('M11 166V142C30 130 44 120 58 118C74 121 92 136 109 146V166Z', '#a8946a')
    + g(person({ hair: 'cloth', beard: true, dress: 'robe', cloth: '#ded6c2', armF: [[18, 26], [24, 17]], armB: [[-14, 33], [-11, 44]], sash: '#6b7a8c', collar: false, itemsB: dbl('M-11 100V16', 1.4, WOOD), items: sh('M-13 20C-17 40 -16 70 -13 94H-3L-5 44L-2 20Z', '#6b7a8c') + circ(24, 9, 7.5, GOLD, ' opacity=".35" stroke="none"') + star(24, 9, 5.4, GOLD) + sh('M19.800 14.500h8.400l-2 3.200h-4.400z', CARNELIAN) }), 60, 119, .96, true),

  'wheel-of-fortune': () => box(DAY) + at(22, 42, .5, PIP.wands()) + at(98, 42, .5, PIP.cups()) + at(22, 152, .5, PIP.swords()) + at(98, 153, .5, PIP.pentacles())
    + dbl('M37 62C27 66 30 76 25 82C20 90 28 98 24 106C21 114 30 120 35 127', 3, MALACHITE) + sh('M33.500 125.500L40.500 128.500L38 133L32 130Z', MALACHITE) + ln('M40.500 131L44 133.500', .7, CARNELIAN)
    + circ(60, 99, 29, GOLD) + circ(60, 99, 24.5, LAPIS) + ln(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `M${f(60 + 8 * Math.cos(a))} ${f(99 + 8 * Math.sin(a))}L${f(60 + 24.5 * Math.cos(a))} ${f(99 + 24.5 * Math.sin(a))}`; }).join(''), 1.3, GOLD) + circ(60, 99, 8, PAPER) + PARTS.ankh(60, 100.4, .55, CARNELIAN)
    + g(sphinx(), 58, 70.5, .78) + g(person({ head: 'jackal', armF: 'up', armB: 'down', sash: CARNELIAN }), 97, 131, .42, false, -14),

  'justice': () => box(SAND) + sh('M27 44H93V102H27Z', CARNELIAN) + ln('M38 44V102M49 44V102M60 44V102M71 44V102M82 44V102', .5, '#8f3a26') + land() + column(19, 40, 152, STONE, GOLD) + column(101, 40, 152, STONE, GOLD)
    + g(PARTS.throne(GOLD), 44, 148, 1.08) + g(person({ sex: 'f', pose: 'sit', crown: 'feather', armF: 'fwd', armB: 'lap', sash: MALACHITE, items: scales(25, 59, 1.3) + g(plume(), 3, 69, 1.05) }), 44, 148, 1.08),

  'the-hanged-man': () => box(DAY) + land() + column(25, 46, 152, TAWNY, MALACHITE) + column(95, 46, 152, TAWNY, MALACHITE) + sh('M15 40H105V46H15Z', TAWNY) + ln('M60 46V53', 1.2)
    + circ(59, 135, 11.5, GOLD) + g(person({ pose: 'stand', hair: 'bald', armF: 'chest', armB: 'chest', sash: LAPIS }), 60, 52, .92, false, 180),

  'death': () => { const god = { head: 'jackal', pose: 'stand', armF: [[17, 33], [25, 43]], armB: [[-4, 34], [10, 43]], sash: GOLD }; return box(DUSK) + sun(86, 58, 8.5) + sh('M60 70C66 56 76 55 83 66H89C96 55 104 56 109 66V70Z', DUNE) + land()
    + g(person(god), 46, 152, 1.08)
    + dbl('M20 101C13 100 12 90 17 86', 1.6, GOLD) + dbl('M27 104V147', 2.6, GOLD) + dbl('M88 104V147', 2.6, GOLD) + sh('M23 147h9v5h-9zM84 147h9v5h-9z', GOLD)
    + sh('M20 99H94V103.500H20Z', GOLD) + sh('M94 91.500C99 89.500 104.500 92.500 104.500 97.500C104.500 101 100.500 103.500 96 103.500H94Z', GOLD) + circ(99.5, 96, .8, INK, ' stroke="none"')
    + sh('M24 99V89.500H28V93.500C34 91 44 90.500 56 90.500H80C84 90.500 86 93 86 95.500V99Z', WHITE) + ln('M36 91.800V99M48 90.800V99M60 90.500V99M72 90.500V99', .5, '#b9a77c')
    + sh('M80 90.500C80 84 92.500 84 92.500 91.500C92.500 95.500 90 99 86 99H82Z', GOLD) + ln('M82.500 87.500L84 98M86 85.800V99M89.500 87L88.500 98', .8, LAPIS)
    + g(person({ ...god, part: 'arms' }), 46, 152, 1.08) + jar(62, GOLD) + jar(70, INK) + jar(78, TAWNY) + jar(86, LAPIS); },

  'temperance': () => box(DAY) + sun(95, 56, 8) + land(152, '#b9cf94') + water(66, 152, 43, 14) + plant(20, 152, 12, .9) + plant(30, 152, 7, .7)
    + g(person({ sex: 'f', crown: 'sun', armF: [[18, 32], [26, 40]], armB: [[-2, 30], [15, 22]], sash: FAIENCE, itemsB: wing(), items: g(vase(GOLD), 16, 21, 1, false, 60) + g(vase(LAPIS), 27, 40, 1) + ln('M28 14C29.500 18 28 22 27.500 26', 1.5, FAIENCE) }), 54, 152, 1.04),

  'the-devil': () => box(NIGHT) + g(star(0, 0, 8, CARNELIAN), 60, 41, 1, false, 180) + land(152, '#5a4636') + sh('M42 132H78V152H42Z', '#3a3230') + `<circle cx="60" cy="142" r="2.800" fill="none" stroke="${GOLD}" stroke-width="1.100"/>`
    + g(person({ head: 'set', pose: 'stand', armF: 'up', armB: 'down', sash: CARNELIAN, cloth: '#e9d9b6', items: dbl('M-13 44L-17.500 58', 1.6, TAWNY) + sh('M-17.500 58C-21 60 -21 64 -18.500 67C-18 64 -16 63 -15 60Z', CARNELIAN) }), 60, 132, .92)
    + g(person({ armF: 'down', armB: 'down', sash: GOLD }), 26, 152, .52) + g(person({ sex: 'f', armF: 'down', armB: 'down', sash: GOLD }), 94, 152, .52, true)
    + ln('M29 126C40 134 50 140 57.500 142M91 126C80 134 70 140 62.500 142', .9, TAWNY),

  'the-tower': () => box(NIGHT) + stars([[84, 42, 2], [98, 64, 2], [24, 72, 2], [94, 104, 1.8], [22, 118, 1.8]]) + sh('M11 28H54C54 38 46 42 38 40C34 46 21 46 17 40C13 40 11 38 11 36Z', '#56607c')
    + sh('M32 166L43 146H77L88 166Z', '#8c826c') + sh('M47 146L51 72H69L73 146Z', STONE) + ln('M50.500 84H69.500M49.500 100H70.500M48.500 122H71.500M60 72V84M55 84V100M65 84V100M60 100V122', .5) + sh('M57 106h6v9.500h-6zM57 128h6V146h-6z', INK)
    + sh('M49 72L50 65H70L71 72Z', STONE) + sh('M52 65C50 59 54 57 55 52C58 56 58 59 60 61C61 57 64 56 65 52C68 57 69 61 67 65Z', CARNELIAN) + sh('M56 65C56 62 58 61 59 59C61 61 62 63 62 65Z', GOLD)
    + sh('M63 108C67 106 69 102 68 99C71 102 72 107 68 111Z', CARNELIAN) + g(sh('M-9 0L-7.500 -7L-3.500 -2L0 -9L3.500 -2L7.500 -7L9 0Z', GOLD), 78, 56, 1, false, 30)
    + sh('M20 32L45 48L38 51L60 67L41 57L48 53.500Z', GOLD)
    + g(person({ armF: 'up', armB: 'up', sash: LAPIS }), 30, 86, .42, false, 200) + g(person({ sex: 'f', armF: 'up', armB: 'up', hair: 'short', sash: CARNELIAN }), 92, 94, .42, true, 160),

  'the-star': () => box(NIGHT) + star(60, 52, 14, GOLD, .42) + g(star(0, 0, 9, WHITE, .42), 60, 52, 1, false, 36) + stars([[27, 40], [40, 62, 2.2], [88, 40], [96, 64, 2.2], [22, 72, 2.2], [101, 90, 2.2], [80, 74, 2]])
    + water(11, 146, 98, 20) + sh('M11 146H64C64 152 61 160 57 166H11Z', '#b7c98a') + ln('M11 146H64', 1) + g(PARTS.papyrus(), 20, 146, 1.2) + g(ibis(), 20, 102.5, .9)
    + g(person({ sex: 'f', pose: 'kneel', crown: 'star', armF: [[18, 32], [27, 38]], armB: [[-17, 30], [-24, 36]], sash: LAPIS, items: g(vase(GOLD), 28, 84, 1, false, 100) + ln('M42 87C44.500 91 44 96 43.500 101', 1.5, FAIENCE) + g(vase(GOLD), -25, 82, 1, false, -100) + ln('M-39 85C-41 89 -40.500 94 -40 99', 1.5, FAIENCE) }), 44, 146, 1),

  'the-moon': () => box(NIGHT) + circ(60, 51, 13.5, WHITE) + sh('M60 37.500A13.500 13.500 0 0 1 60 64.500A9.500 13.500 0 0 0 60 37.500Z', GOLD) + stars([[38, 72, 1.8], [48, 78, 1.8], [72, 78, 1.8], [82, 72, 1.8], [60, 82, 1.8], [24, 44, 2.2], [96, 44, 2.2]])
    + sh('M11 98C30 92 50 95 60 97C70 95 90 92 109 98V166H11Z', '#bba36c') + g(tower(), 24, 100, 1) + g(tower(), 96, 100, 1)
    + sh('M53 146C49 131 64 122 58 110C56 104 58 100 60 97C62 100 64 105 66 111C72 123 60 133 69 146Z', '#ead7a4')
    + g(jackal(INK), 33, 134, .95) + g(jackal(WHITE), 87, 134, .95, true) + water(11, 146, 98, 20) + circ(60, 143.5, 3.4, GOLD) + g(scarab(LAPIS), 60, 155, .8),

  'the-sun': () => box(DAY) + ln(Array.from({ length: 9 }, (_, i) => { const a = (22 + i * 17) * Math.PI / 180; return `M60 52L${f(60 + 52 * Math.cos(a))} ${f(52 + 52 * Math.sin(a))}`; }).join(''), .9, GOLD) + `<g stroke-width=".5">${Array.from({ length: 9 }, (_, i) => { const a = (22 + i * 17) * Math.PI / 180; return circ(60 + 52 * Math.cos(a), 52 + 52 * Math.sin(a), 1.5, GOLD); }).join('')}</g>` + circ(60, 52, 14, GOLD) + circ(60, 52, 9.5, CARNELIAN)
    + sh('M11 116H109V134H11Z', STONE) + ln('M11 122H109M11 128H109M22 116V122M44 116V122M66 116V122M88 116V122M33 122V128M55 122V128M77 122V128M99 122V128M22 128V134M44 128V134M66 128V134M88 128V134', .5) + [20, 36, 84, 100].map(x => g(PARTS.umbel(), x, 117, .85)).join('') + land()
    + g(PARTS.horse(WHITE, CARNELIAN), 56, 152, 1) + g(person({ pose: 'ride', hair: 'sidelock', armF: 'up', armB: 'rein', sash: CARNELIAN, collar: GOLD, items: dbl('M23 42V-8', 1.1, WOOD) + sh('M23 -8C12 -12 2 -4 -10 -8V6C2 10 12 2 23 6Z', CARNELIAN) }), 53, 138, .6),

  'judgement': () => box(DAY) + ln('M60 48L34 96M60 48V100M60 48L86 96M60 48L47 98M60 48L73 98', .7, GOLD) + g(PARTS.wingedDisc(), 60, 44, 1.25)
    + sh('M11 114L30 94L46 110L64 90L84 110L98 98L109 108V152H11Z', WHITE) + water(11, 120, 98, 32) + land()
    + g(person({ armF: 'up', armB: 'high', sash: LAPIS }), 30, 151, .6) + coffin(16, 128, 28, 24, GOLD)
    + g(person({ sex: 'f', armF: 'up', armB: 'high', sash: CARNELIAN }), 90, 151, .6, true) + coffin(76, 128, 28, 24, GOLD)
    + g(person({ hair: 'sidelock', armF: 'up', armB: 'up', sash: GOLD }), 60, 151, .5) + coffin(48, 134, 24, 18, LAPIS),

  'the-world': () => box('#dce9ec') + `<circle cx="60" cy="97" r="33" fill="none" stroke-width="6.300"/><circle cx="60" cy="97" r="33" fill="none" stroke="${MALACHITE}" stroke-width="5"/><circle cx="60" cy="97" r="33" fill="none" stroke="${GOLD}" stroke-width="1.200" stroke-dasharray="1.500 4"/>` + sh('M55 60.500L64 59.500L66.500 64L64 68.500L55 67.500Z', MALACHITE) + circ(61.5, 62.4, .8, GOLD, ' stroke="none"')
    + g(person({ sex: 'f', crown: 'lotus', armF: 'out', armB: 'back', sash: CARNELIAN, items: ln('M26 38V22', 1, MALACHITE) + g(PARTS.lotus(), 26, 22, .6), itemsB: ln('M-22 40V24', 1, MALACHITE) + g(PARTS.lotus(), -22, 24, .6) }), 60, 127, .6)
    + g(canopic('human'), 21, 58, 1) + g(canopic('falcon', true), 99, 58, 1) + g(canopic('lion'), 21, 162, 1) + g(canopic('jackal', true), 99, 162, 1),
};

// What each picture shows, in a line, for the card sheet and for readers who cannot see it.
export const SHOWS = {
  'the-fool': 'A youth with a lotus and a bundle steps toward a cliff edge under the sun, a hound leaping at his heels.',
  'the-magician': 'Thoth, the ibis-headed scribe of the gods, lifts an ankh over a table that holds the four suits.',
  'the-high-priestess': 'Isis sits enthroned between a dark pillar and a light one, a scroll on her knee and the crescent moon at her feet.',
  'the-empress': 'Hathor, crowned with horns and the sun, sits among papyrus by the river with a papyrus sceptre and an ankh.',
  'the-emperor': 'Pharaoh in the double crown holds the was sceptre and the flail, the Horus falcon on its standard behind him and the pyramids beyond.',
  'the-hierophant': 'A high priest in a leopard skin raises his hand in blessing over two worshippers, a djed pillar staff in his grip.',
  'the-lovers': 'A man and a woman join hands beneath the winged sun, a lotus growing between them.',
  'the-chariot': 'A king in the blue crown drives a chariot drawn by a dark horse and a light one under a band of stars.',
  'strength': 'A woman crowned with a lotus rests her hand on the head of a lion, and it sits quietly beside her.',
  'the-hermit': 'An old man in a mantle stands alone on a dune at night, holding up a lamp with a star in it.',
  'wheel-of-fortune': 'A wheel turns with a sphinx seated on top, Anubis rising on one side and a serpent going down the other, the four suits in the corners.',
  'justice': 'Ma’at, the feather of truth on her head, sits between two pillars holding the scales that weigh a heart against a feather.',
  'the-hanged-man': 'A man hangs by his feet from a beam between two pillars, calm, with a golden disc behind his head.',
  'death': 'Anubis, the jackal-headed guide of the dead, tends a mummy on a lion bed as the sun sets between two hills.',
  'temperance': 'A winged goddess crowned with the sun pours water from one jar to another, one foot on land and one in the pool.',
  'the-devil': 'Set stands on a dark block under an upturned star, holding a torch downward, with a man and a woman roped to the block.',
  'the-tower': 'Lightning strikes a tower, its crown flies off, flames burst out and two people fall.',
  'the-star': 'A woman crowned with a star kneels by a pool at night and pours water onto the land and into the water, an ibis watching from the papyrus.',
  'the-moon': 'A jackal and a dog howl at the moon between two towers, while a scarab lifts the sun from the pool.',
  'the-sun': 'The sun reaches down with its rays as a child rides a white horse with a red banner before a garden wall.',
  'judgement': 'Under the winged sun a man, a woman and a child rise from their coffins with their arms lifted.',
  'the-world': 'A dancer moves inside a serpent that bites its own tail, with the four guardian jars in the corners.',
};
