// face-kit.js — the painter's box for the Tarot site's Egyptian deck: the pigments, the pen,
// a figure drawn by the old canon (head and legs in profile, eye and shoulders square), and
// the signs and furniture the cards share. Everything returns SVG text. A figure stands with
// its feet at 0,0 and looks right; flip it to look left.
const INK = '#24170e', PAPER = '#f3e7cd', SAND = '#ecdcb2', LAPIS = '#2d5c92', FAIENCE = '#3c9a93', MALACHITE = '#5b8c4f', CARNELIAN = '#b5472c', GOLD = '#dba83c', WHITE = '#fbf6e8', NIGHT = '#22365e', TAWNY = '#c98f3e', SKM = '#b0623c', SKF = '#e2b875', GREEN = '#6f9d6a';
const FONT = 'font-family:Title Page,Libre Caslon Text,Georgia,serif';
const f = n => +(+n).toFixed(2);
const g = (body, x = 0, y = 0, s = 1, flip = false, rot = 0) => `<g transform="translate(${f(x)} ${f(y)})${rot ? ` rotate(${rot})` : ''} scale(${flip ? -s : s} ${s})">${body}</g>`;
const sh = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const ln = (d, w = .7, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const dbl = (d, w, c, o = 1.3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(w + o)}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const circ = (x, y, r, fill, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}"${extra}/>`;
const word = (t, x, y, s, c = INK) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${s}" fill="${c}" stroke="none" style="${FONT}">${t}</text>`;
const star = (x, y, r, fill, k = .4) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; return `${f(x + q * Math.cos(a))} ${f(y + q * Math.sin(a))}`; }).join('L')}Z" fill="${fill}"/>`;
export const KIT = { INK, PAPER, SAND, LAPIS, FAIENCE, MALACHITE, CARNELIAN, GOLD, WHITE, NIGHT, TAWNY, SKM, SKF, GREEN, FONT, f, g, sh, ln, dbl, circ, word, star };

// ---- heads ----
const EYE = (x = 4, y = 9.7) => `<path d="M${f(x - 1.8)} ${y}Q${x} ${f(y - 1.3)} ${f(x + 1.8)} ${y}Q${x} ${f(y + 1.1)} ${f(x - 1.8)} ${y}Z" fill="#fff" stroke-width=".45"/>${circ(x + .1, y - .05, .75, INK, ' stroke="none"')}${ln(`M${f(x - 1.8)} ${y}H${f(x - 3.4)}M${f(x - 2)} ${f(y - 1.4)}Q${x} ${f(y - 2.4)} ${f(x + 2)} ${f(y - 1.3)}`, .5)}`;
const FACE = 'Q4.6 3.800 6 7.600L6.200 9.300L8.400 11.500L6.800 11.900L7.300 13L6.400 13.400L6.300 14.600Q5 16.200 2 15.600V19.800H-3';
const LAPPETS = c => sh('M-3 7.500L-8.500 11V29H-3Z', c) + ln('M-8.5 15H-3M-8.5 19H-3M-8.5 23H-3M-8.5 27H-3', .5, GOLD) + sh('M0 14.500H3.200L4.600 28H.8Z', c) + ln('M.3 18H3.600M.6 22H4M.8 26H4.400', .5, GOLD);
const HEADS = {
  human: (skin, hair) => {
    const bald = hair === 'bald' || hair === 'sidelock', face = sh(bald ? `M-5.600 9.500C-5.400 4.500 0 2.800 3.600 4.200${FACE.replace('Q4.6 3.800 6 7.600', 'Q5.800 5.200 6 7.600')}V14.500Q-5.600 13 -5.600 9.500Z` : `M-1.500 5.500${FACE}V12Z`, skin);
    const wig = {
      short: sh('M-3 19.800C-7 17 -7.600 11 -6.600 8C-5 3.400 1 2.500 4 4.100C5.500 4.900 6.300 6.300 6.300 7.600L2.900 8.200C2.900 10 2.500 11.400 1.100 12L-.4 12.300V19.800Z', INK),
      long: sh('M-7.600 30V9C-6.500 3.400 1 2.500 4 4.100C5.500 4.900 6.300 6.300 6.300 7.600L2.900 8.200C2.900 10 2.500 11.400 1.700 12L3.800 28H.2L-1.100 14.500L-2.400 30Z', INK) + ln('M-7 8.400L6.200 6.700', 1.1, GOLD),
      nemes: sh('M6.300 7.400C6.100 4.400 3 2.800 0 2.800C-5 2.800 -8.200 6 -9.800 12L-11.400 20.500H-3.800L-2.400 13L1.300 12.200C2.500 11.400 2.900 10 2.900 8.200Z', GOLD) + ln('M-8.400 8.500L1.800 10.400M-9.600 12L-2.200 13.600M-10.300 15.500L-3 16.800M-10.900 18.600L-3.500 19.400M-3 3.800L-1 9.800M1.500 3L2.600 8.200', .8, LAPIS) + sh('M.2 12.400L2.200 12.100L4.800 27H1Z', GOLD) + ln('M.8 16H3M1.400 20H3.700M1.900 24H4.300', .8, LAPIS) + sh('M6.200 6.800C8.600 6.200 9.400 3.800 8 2C6.800 3 6.200 4.800 6.200 6.800Z', GOLD),
      cloth: sh('M6.300 7.400C6.100 4.400 3 2.800 0 2.800C-5 2.800 -8 6 -8.600 12L-8.800 19H-3.400L-2.400 13L1.300 12.200C2.500 11.400 2.900 10 2.900 8.200Z', WHITE) + ln('M-7.600 8.500L2 10M-8.500 12.500L-2.300 13.500M-8.700 16L-3 16.700', .8, CARNELIAN),
      sidelock: sh('M-1 6.500C-4.500 10 -5 15 -3 19.500C-1.800 21.500 .8 20.500 0 18.600C-1.500 15 -.8 11 1.500 8Z', INK),
      bald: '',
    }[hair] || '';
    return face + (bald ? ln('M-.8 9.600q1.800 -.5 1.700 1.300q-.1 1.200 -1.400 1.200', .5) : '') + EYE() + wig;
  },
  jackal: () => LAPPETS(LAPIS) + sh('M-3 19.800V10L-6 -3.500L-2.600 3.200L-.6 -4.200L1.800 6.200Q6 7.800 13 11.400L12.400 13.600L4.500 14.800Q2.600 15.800 2.600 19.800Z', INK) + circ(3, 9.4, .9, GOLD, ' stroke="none"') + ln('M4.5 14.800L9 13.200', .4, GOLD),
  ibis: () => LAPPETS(LAPIS) + sh('M-3 19.800V10C-3 5.500 0 4 2.600 4.400C5.400 4.800 6.400 6.800 6.200 8.400C10.500 9.500 13.400 14 14.200 21C10 14.500 7 12.600 3.600 12.400Q2.600 15 2.600 19.800Z', INK) + circ(3.2, 8, .9, WHITE, ' stroke="none"'),
  falcon: () => LAPPETS(LAPIS) + sh('M-3 19.800V9C-3 4.500 0 3.400 3 4.400C5.500 5.300 6.100 7.800 6.600 9.300L9.400 11.200Q7.800 12.700 6.500 12L5 14.600Q3 16 2.600 19.800Z', WHITE) + sh('M-3 9C-3 4.500 0 3.400 3 4.400C4.400 4.900 5.200 6 5.700 7.200C3 6.600 .5 7.400 -3 11Z', LAPIS) + ln('M3.800 10.400Q4.400 13 2.400 14.800', 1.1) + circ(3.9, 9, 1, INK, ' stroke="none"') + sh('M6.600 9.300L9.400 11.200Q7.800 12.700 6.500 12Z', INK),
  set: () => LAPPETS(LAPIS) + sh('M-3 19.800V9L-5 -4.500H-1.800L-.8 4.500L.8 -4.500H3.800L3.200 6.400Q8.500 8 11.400 13.200Q13 17.500 10.800 18.800Q9.800 15.400 7 13.800Q4 14.400 2.600 19.800Z', '#8f3a26') + circ(3.4, 9.4, .9, GOLD, ' stroke="none"'),
  lion: () => LAPPETS(LAPIS) + circ(-1, 4.6, 2, TAWNY) + sh('M-4 19.800V9C-4 4.400 1 3 4.400 4.600C7.600 6 9.800 8.800 9.800 11.200L8.200 13.200L5 14.600Q3 16 2.600 19.800Z', TAWNY) + circ(4.4, 8.8, .8, INK, ' stroke="none"') + ln('M9.800 11.200L7.600 11M8.200 13.200Q6.500 13.400 5.600 12.200', .5),
};
const CROWNS = {
  white: () => sh('M-6.800 7.600C-7.400 0 -5 -9 -2.200 -13.400C-.8 -15.600 1.800 -15.600 2.600 -13.200C4.200 -8 5.400 0 6.300 7.200Q0 4.600 -6.800 7.600Z', WHITE),
  red: () => sh('M-7 8V-10.500H-4.400V-.4Q1 1 6.400 2.800V7.200Q0 4.600 -7 8Z', CARNELIAN) + ln('M-4.400 -1.500C-1 -5.500 3.400 -6.400 5.200 -3.800C6.200 -2 4.600 -.6 3.400 -1.800', .8),
  double: () => CROWNS.red() + sh('M-4.400 1.200C-4.800 -4 -3 -11.500 -1 -15C0 -16.800 2 -16.800 2.600 -14.800C3.800 -10 4.800 -3 5.400 2.500Q1 1.200 -4.400 1.200Z', WHITE),
  blue: () => sh('M-7 8C-8.500 2 -7.500 -4.500 -2.500 -7C3 -9 6.800 -3 6.300 7.200Q0 4.600 -7 8Z', LAPIS) + `<g stroke="none">${[[-4, 1], [-1, -2.5], [2.5, 0], [-2, 4], [3, 4], [1, -5.5]].map(([x, y]) => circ(x, y, .7, GOLD)).join('')}</g>` + CROWNS.uraeus(),
  atef: () => sh('M-6.400 6.600C-10.800 .5 -10 -9 -5.800 -13C-5.600 -6 -5.400 0 -4.800 6Z', FAIENCE) + sh('M5.800 6C10.200 .5 9.600 -9 5.400 -13C5 -6 5 0 4.600 5.400Z', FAIENCE) + CROWNS.white(),
  horns: () => sh('M-4 4.800H4V1.800H-4Z', GOLD) + sh('M-3.600 1.800C-9.400 -3 -9.400 -10.500 -5.800 -15C-6.200 -9.500 -4.600 -5.200 -1.600 -3ZM3.600 1.800C9.400 -3 9.400 -10.500 5.800 -15C6.200 -9.500 4.600 -5.200 1.600 -3Z', INK) + circ(0, -7.6, 5.2, CARNELIAN),
  throne: () => sh('M-4 3.800V-11H-.6V-5H4.400V3.800Z', GOLD) + ln('M-4 .6H4.400', .6),
  feather: () => ln('M-6.800 7.800Q0 5 6.300 7', 1.3, CARNELIAN) + sh('M.4 4.400C-4.800 -3 -3.800 -12 0 -15.200C4.800 -15.200 5.800 -8.400 4.200 -3.600C3.400 -1 1.600 2.200 .4 4.400Z', WHITE) + ln('M.4 4.400C1.200 -4 .8 -10.500 0 -15.200M.9 -1L3.800 -3.400M1 -5L4.600 -7.600M.7 -9L4.200 -11.600M.6 -1.500L-2.600 -4M.8 -5.500L-3.400 -8.200M.5 -9.500L-2.600 -12', .45),
  sun: () => circ(0, -4.600, 6.2, CARNELIAN) + ln('M5.400 .5C9 -.5 10 -4.500 7.600 -7.500', 1.5, GOLD),
  moon: () => circ(0, -6, 4.8, WHITE) + sh('M-6.800 -3A6.800 6.800 0 0 0 6.800 -3A7.400 9.600 0 0 1 -6.800 -3Z', GOLD),
  plumes: () => sh('M-3.800 3.800H3.800V.8H-3.800Z', GOLD) + sh('M-3.400 .8V-12.500C-3.400 -15.800 -.3 -15.800 -.3 -12.500V.8ZM.3 .8V-12.500C.3 -15.800 3.400 -15.800 3.400 -12.500V.8Z', GOLD) + ln('M-1.850 .8V-14M1.850 .8V-14', .45) + circ(0, -1.800, 2.5, CARNELIAN),
  star: () => ln('M0 3.800V-3', .9) + star(0, -8.500, 6.8, GOLD, .36),
  uraeus: () => sh('M6.200 6.800C8.600 6.200 9.400 3.800 8 2C6.800 3 6.200 4.800 6.200 6.800Z', GOLD),
  lotus: () => g(PARTS.lotus(), 0, 4, .8),
};

// ---- the figure ----
const ARM_F = { down: [[13.5, 33], [13, 44]], fwd: [[16.5, 31.5], [25, 28]], up: [[19, 25], [23, 12]], chest: [[13, 33], [5, 28]], out: [[19, 30], [26, 38]], low: [[15, 33], [22, 42]], high: [[17, 21], [25, 10]] };
const ARM_B = { down: [[-13.5, 33], [-13, 44]], chest: [[-13.5, 33], [-3, 29]], lap: [[-11, 34], [3, 47]], rein: [[-4, 33], [13, 37]], up: [[-19, 25], [-23, 12]], fwd: [[-3, 32], [14, 30]], back: [[-17, 31], [-22, 40]], high: [[-2, 27], [15, 14]] };
export function person(o = {}) {
  const sex = o.sex || 'm', pose = o.pose || 'stride', skin = o.skin || (sex === 'f' ? SKF : SKM), sit = pose === 'sit' || pose === 'ride', dy = pose === 'kneel' ? 46 : sit ? 24 : 0;
  const dress = o.dress || (sex === 'f' ? 'sheath' : 'kilt'), cloth = o.cloth || WHITE, sash = o.sash || GOLD, hair = o.hair || (sex === 'f' ? 'long' : 'short'), head = o.head || 'human', wide = sex === 'f' ? 12 : 14;
  const arm = (a, x) => { const [[ex, ey], [hx, hy]] = a; return dbl(`M${x} 22L${ex} ${ey}L${hx} ${hy}`, 4, skin) + circ(hx, hy, 2.5, skin) + ln(`M${f(hx + (ex - hx) * .28 - 1.6)} ${f(hy + (ey - hy) * .28 + 1.6)}L${f(hx + (ex - hx) * .28 + 1.6)} ${f(hy + (ey - hy) * .28 - 1.6)}`, 1.2, GOLD); };
  const up = body => dy ? `<g transform="translate(0 ${dy})">${body}</g>` : body, foot = (x, y = 97.6, l = 8.5) => dbl(`M${x} ${y}h${l}`, 3, skin), leg = d => dbl(d, 5.2, skin);
  const long = dress === 'sheath' || dress === 'robe' || dress === 'mummy';
  let legs = '', skirt = '';
  if (dress === 'mummy') skirt = sh('M-9 21.500Q-9 18.600 -6.500 18.600H6.500Q9 18.600 9 21.500L6.500 44L5.500 93H11.500V100H-6.500V93H-5.500L-6.500 44Z', cloth) + ln('M-7.6 30L7.8 27M-7 38L7 35M-6.400 48H6.200M-6 58H6M-5.800 68H5.800M-5.600 78H5.600M-5.500 88H5.500', .4, '#b9a77c');
  else if (pose === 'sit') {
    legs = long ? foot(14, 97.4, 8) + foot(17, 97.4) : leg('M14.500 74V95.500') + foot(14) + leg('M0 72.500H17') + leg('M17.500 73V95.500') + foot(17);
    skirt = (long ? sh('M-7.500 65.500H7L19.500 68.500L20.500 77L18.500 94H12L12.500 78H-8Z', cloth) + sh('M12.100 91H18.900L18.500 94H12Z', sash) : sh('M-7.500 65.500H7L19.500 68.500V77H-8Z', cloth) + ln('M-4 68L16 71.500M-6 72H19', .4, '#b9a77c')) + sh('M-7.300 64.800H7.300V68H-7.300Z', sash);
  } else if (pose === 'kneel') {   // sitting back on the heels
    legs = dbl('M-5 97.400h-5.500', 3, skin) + leg('M15 94.500L-4 96.800');
    skirt = (long ? sh('M-7.500 87.500H7L19 90V97L-7.500 99Z', cloth) : leg('M-1 90L15.500 92.500') + sh('M-7.500 87.500H7L11 90V95.500L-7.500 96Z', cloth)) + sh('M-7.300 86.800H7.300V90H-7.300Z', sash);
  } else if (pose === 'ride') {
    legs = leg('M0 73L12.500 80L10 94.500') + dbl('M9.500 96.500l7 1', 3, skin);
    skirt = sh('M-7.500 65.500H7L14 76L8 81.500L-8 77Z', cloth) + sh('M-7.300 64.800H7.300V68H-7.300Z', sash);
  } else {
    const stride = pose === 'stride';
    legs = long ? foot(-3.5, 97.4, 8) + foot(stride ? 2.5 : 0, 97.4) : stride ? leg('M-4.500 60L-6.500 80L-7 95.500') + foot(-7.5) + leg('M4 60L7.500 80L7 95.500') + foot(6.5) : leg('M-2.500 60V95.500') + foot(-3) + leg('M2 60L2.500 95.500') + foot(2);
    skirt = dress === 'sheath' ? sh('M-9 29.500H9L7 43Q9.600 56 7.600 70L6.600 94H-6.600L-7.600 70Q-9.600 56 -7 43Z', cloth) + sh('M-7.100 42H7.100L7.300 45H-7.300Z', sash) + sh('M-6.700 91H6.700L6.600 94H-6.600Z', sash)
      : dress === 'robe' ? sh('M-7 41H7L9 93H-8.500Z', cloth) + ln('M-3 45L-4.500 92M3 45L5 92', .4, '#b9a77c') + sh('M-7.200 40.800H7.200V44H-7.200Z', sash)
      : sh('M-7 41H7L9.800 66H-9.300Z', cloth) + ln('M-4.500 45L-6.500 65M4.500 45L7 65', .4, '#b9a77c') + sh('M-7.200 40.800H7.200V44H-7.200Z', sash) + sh('M-1.700 44h3.400l1.300 15.500h-6Z', sash);
  }
  const torso = dress === 'mummy' ? '' : sh(`M-${wide} 21.500Q-${wide} 18.600 -${wide - 3} 18.600H${wide - 3}Q${wide} 18.600 ${wide} 21.500L${sex === 'f' ? '9 30H-9' : '6.500 43H-6.500'}Z`, skin) + (dy && dress === 'sheath' ? sh('M-9 29.500H9L7 43H-7Z', cloth) : '') + (o.pelt ? sh(`M-${wide} 21.500Q-${wide} 18.600 -${wide - 3} 18.600H-1L7 43H-6.500Z`, TAWNY) + `<g stroke="none">${[[-9, 23], [-5, 27], [-8, 31], [-2, 33], [-4, 38], [2, 40], [-6, 41]].map(([x, y]) => circ(x, y, .9, INK)).join('')}</g>` : '');
  const neck = sh('M-3 14H2.600V20H-3Z', skin, ' stroke="none"'), collar = o.collar === false ? '' : sh('M-8.600 19A8.600 7.800 0 0 0 8.600 19Z', o.collar || FAIENCE) + ln('M-5.600 19.300A5.600 4.800 0 0 0 5.600 19.300', 1.1, GOLD);
  const aB = dress === 'mummy' ? '' : arm(typeof o.armB === 'object' ? o.armB : ARM_B[o.armB || 'down'], -wide + 2), aF = dress === 'mummy' ? circ(-2.5, 31, 2.4, skin) + circ(3, 31, 2.4, skin) : arm(typeof o.armF === 'object' ? o.armF : ARM_F[o.armF || 'down'], wide - 2);
  const beard = o.beard ? sh('M4.400 15.400L6 21.500H3.800L2.800 15.800Z', head === 'human' && skin !== GREEN ? INK : LAPIS) : '';
  const top = (HEADS[head] || HEADS.human)(skin, hair) + beard + (o.crown ? CROWNS[o.crown]() : '');
  if (o.part === 'arms') return `<g transform="translate(0 -100)">${up(aB + aF)}</g>`;   // the arms alone, to lay over something the figure stands behind
  return `<g transform="translate(0 -100)">${o.itemsB || ''}${legs}${dress === 'mummy' ? skirt : ''}${up(torso + neck + collar)}${dress === 'mummy' ? '' : skirt}${up(aB)}${o.items || ''}${up(aF + top)}</g>`;
}

// ---- the suits, as Egypt would have cut them: the was sceptre, the lotus cup, the sickle sword, the star disc ----
export const SUIT_COLOR = { wands: CARNELIAN, cups: LAPIS, swords: '#c9973a', pentacles: MALACHITE };
export const PIP = {
  wands: () => sh('M-1.7 16V-11L-3.4 -15L-5.8 -20.6L-1.8 -18.2L5.8 -21L7 -17.4L1.7 -13.8V16L4.4 20.8H1.9L0 17.8L-1.9 20.8H-4.4Z', CARNELIAN) + sh('M-1.7 -9.5H1.7V-6.5H-1.7ZM-1.7 9H1.7V12H-1.7Z', GOLD) + circ(1.6, -17.6, .7, PAPER, ' stroke="none"'),
  cups: () => sh('M-11 -15L-7.2 -9.5L-3.6 -16L0 -9.5L3.6 -16L7.2 -9.5L11 -15C11.5 -3 7 2.5 2 4V10.5C5.5 11.2 8 12.6 8.6 15.5H-8.6C-8 12.6 -5.5 11.2 -2 10.5V4C-7 2.5 -11.5 -3 -11 -15Z', LAPIS) + ln('M0 -9.5V1.5M-7.2 -9.5C-6.6 -3 -4.6 .4 -2 2M7.2 -9.5C6.6 -3 4.6 .4 2 2', .6, PAPER) + sh('M-2 4H2V10.5H-2Z', GOLD) + sh('M-8.6 15.5C-8 12.6 -5.5 11.2 -2 10.5H2C5.5 11.2 8 12.6 8.6 15.5Z', FAIENCE),
  swords: () => sh('M-1.7 8V-1C-1.7 -5 0 -7 1.5 -9C4 -12.5 4.6 -16 3 -20.5C9.5 -17 11.4 -10 7.6 -4.6C5.6 -1.8 2.6 -1.4 1.7 2V8Z', '#c9973a') + ln('M.2 6V0C.6 -4 4 -6.5 5.6 -10.5', .55) + sh('M-2.1 8H2.1V18H-2.1Z', LAPIS) + ln('M-2.1 11H2.1M-2.1 14H2.1', .5, PAPER) + sh('M-3.4 18H3.4V20.4H-3.4Z', GOLD) + sh('M-3.6 6.4H3.6V8.4H-3.6Z', GOLD),
  pentacles: () => circ(0, 0, 13, GOLD) + circ(0, 0, 10.2, MALACHITE) + star(0, 0, 9, PAPER, .34) + circ(0, 0, 1.7, CARNELIAN),
};

// ---- signs, plants, beasts and furniture ----
const wing = () => sh('M4 -2.600C14 -6.500 28 -6 38 -1.600C36.500 1.600 33 3 30 3.200C22 6 12 5.400 4 2.800Z', GOLD) + sh('M4 -2.600C14 -6.500 28 -6 38 -1.600C28 -3 14 -2.600 4 .2Z', LAPIS) + ln('M9 .4L8 4.200M14 -.5L13.500 5M19 -1.200L19 5.200M24 -1.800L25 4.800M29 -2L30.500 3.200M33.500 -2L35 1.800', .5);
export const PARTS = {
  head: (kind, skin = SKM, hair = 'short', crown = '') => (HEADS[kind] || HEADS.human)(skin, hair) + (crown ? CROWNS[crown]() : ''),
  wingedDisc: () => wing() + g(wing(), 0, 0, 1, true) + ln('M-3.500 4C-6.500 5.500 -6.500 9 -4.200 9.800M3.500 4C6.500 5.500 6.500 9 4.200 9.800', 1.3, GOLD) + circ(0, 0, 5.4, CARNELIAN),
  lotus: () => sh('M0 0C-7.500 -1.500 -11 -5 -11.800 -9.500C-7 -7.400 -3 -4 0 0ZM0 0C7.500 -1.500 11 -5 11.800 -9.500C7 -7.400 3 -4 0 0Z', LAPIS) + sh('M0 0C-5.400 -3.500 -7.400 -8 -6.600 -12.400C-3 -9.400 -1 -5 0 0ZM0 0C5.400 -3.500 7.400 -8 6.600 -12.400C3 -9.400 1 -5 0 0Z', FAIENCE) + sh('M0 0C-3.400 -5 -2.800 -10.500 0 -14C2.800 -10.500 3.400 -5 0 0Z', LAPIS) + sh('M-3.200 0Q0 2.600 3.200 0Q0 -2.800 -3.200 0Z', MALACHITE),
  umbel: () => sh('M0 0C-3 -3.500 -7.500 -8.500 -9.200 -13Q0 -17.300 9.200 -13C7.500 -8.500 3 -3.500 0 0Z', MALACHITE) + ln('M0 -.5V-14.500M-2.800 -4.500L-5.400 -13.900M2.800 -4.500L5.400 -13.900', .45) + ln('M-9.200 -13Q0 -17.300 9.200 -13', 1.3, GOLD),
  bud: () => ln('M0 0C-1 -5 -4 -7 -5 -11', 1.1, MALACHITE) + sh('M-5 -10.500C-8 -13 -7.600 -17.500 -5.600 -20C-3.200 -17.600 -2.600 -13 -5 -10.500Z', LAPIS),
  papyrus: () => dbl('M0 0V-23', 1.3, MALACHITE, 1) + sh('M0 -21.500C-3 -25 -7.500 -30 -9.200 -34.500Q0 -38.800 9.200 -34.500C7.500 -30 3 -25 0 -21.500Z', MALACHITE) + ln('M0 -22V-36M-2.800 -26L-5.400 -35.400M2.800 -26L5.400 -35.400', .45) + ln('M-9.200 -34.500Q0 -38.800 9.200 -34.500', 1.3, GOLD),
  was: (x, base, len, c = CARNELIAN) => { const t = base - len; return dbl(`M${x} ${base - 3}V${t}`, 1.5, c, 1.1) + ln(`M${x} ${base - 3}l-2.400 3.400M${x} ${base - 3}l2.400 3.400`, 1.2) + sh(`M${x - .9} ${t + 1}L${x - 2.2} ${t - 3}L${x - 4.2} ${t - 7.2}L${x - 1.2} ${t - 5.6}L${x + 5.2} ${t - 7.6}L${x + 6.2} ${t - 5}L${x + 1.8} ${t - 2.4}L${x + .9} ${t + 1}Z`, c); },
  crook: (x, y) => dbl(`M${x} ${y + 9}V${y - 11}C${x} ${y - 18} ${x + 7} ${y - 18} ${x + 7} ${y - 11}`, 1.5, GOLD, 1.1) + ln(`M${x - .7} ${y - 3}h1.400M${x - .7} ${y - 7}h1.400M${x - .7} ${y + 2}h1.400`, .9, LAPIS),
  flail: (x, y) => dbl(`M${x} ${y + 9}L${x - 1} ${y - 12}`, 1.5, GOLD, 1.1) + ln(`M${x - 1} ${y - 12}l-4.500 2.500l-1 10M${x - 1} ${y - 12}l-2.500 3.500v10M${x - 1} ${y - 12}l-.5 4l1 10`, .9, GOLD),
  ankh: (x, y, s = 1, c = GOLD) => g(dbl('M0 -3.500V9M-5 -1H5M0 -3.500C-4.800 -6.500 -3.800 -13 0 -13C3.800 -13 4.800 -6.500 0 -3.500Z', 1.7, c, 1.1), x, y, s),
  horse: (c, trim) => ln('M-22 -27C-28.500 -25 -29 -14 -26.500 -6', 2.8) + dbl('M-16 -19L-19 -10L-17 -1.800', 3.2, c) + dbl('M10 -18L8.500 -9.500L9.500 -1.800', 3.2, c)
    + sh('M-20 -30C-14 -31 -10 -29 -5 -29.500C0 -30 3 -31.500 6 -32C9 -34 12 -40 15 -44C16.500 -46 18 -47.500 19.500 -48L20.600 -52.500L22.800 -48C24.500 -47.500 26 -46 27 -44L32 -36.500C33.200 -34.800 32 -32 30.500 -32.500C29.500 -32.800 28 -34.500 26.500 -37C25 -38 23.500 -38.200 22.500 -37.500C21 -34 19.500 -29 18.500 -25C17.500 -21 15 -18.500 11 -17.500C4 -16 -6 -16.500 -12 -17.500C-17 -18.500 -21 -20.500 -22.500 -24C-23 -26.500 -22 -29 -20 -30Z', c)
    + dbl('M-13 -19.500L-10.500 -11L-13 -1.800', 3.2, c) + dbl('M14.500 -19L19.500 -13L17 -5.500', 3.2, c) + ln('M-18.800 -.6h3.600M-14.800 -.6h3.600M7.700 -.6h3.600M15.400 -4.300h3.400', 2.2)
    + ln('M7.500 -33.500C10.500 -37 13 -42.500 16 -45.500C17.500 -47 18.800 -47.800 19.800 -48', 2.6) + circ(25.4, -43.4, .8, INK, ' stroke="none"') + ln('M31 -34.600L31.800 -34', .6) + sh('M-10 -30.200C-5 -29.200 0 -30.200 4.500 -31.600L5.500 -22.500H-11Z', trim) + ln('M-10.400 -24.500H5.200', .7, GOLD) + ln('M30 -34.500L27 -41.500M30.500 -33.500L6 -34.500', .55) + ln('M18.500 -26C20.500 -28 21.500 -31 21.600 -34', 1.4, trim),
  pyramids: () => sh('M-30 0L-12 -22L6 0Z', '#e3c684') + sh('M-12 -22L6 0H-3Z', '#c9a55e', ' stroke="none"') + sh('M-15.300 -18L-12 -22L-8.700 -18Z', GOLD) + sh('M2 0L14 -14L26 0Z', '#e3c684') + sh('M14 -14L26 0H20Z', '#c9a55e', ' stroke="none"') + ln('M-30 0L-12 -22L6 0M2 0L14 -14L26 0', .8),
  cornice: (x = 11, y = 28, w = 98, h = 7) => `<g stroke="none">${sh(`M${x} ${y}h${w}v${h}h${-w}z`, PAPER)}${[LAPIS, MALACHITE, CARNELIAN].map((c, k) => sh(Array.from({ length: Math.ceil(w / 10.5) }, (_, i) => `M${f(x + i * 10.5 + k * 3.5 + .5)} ${y}h2.5v${h}h-2.500z`).join(''), c)).join('')}</g>` + ln(`M${x} ${y + h}h${w}M${x} ${y + h + 1.6}h${w}`, .7),
  throne: c => sh('M-20 0H29V4.500H-20Z', GOLD) + sh('M-17 -24V-44Q-17 -46 -15 -46H-12.500V-24Z', c) + sh('M-17 -24H12.500V0H-17Z', c) + sh('M-17 -9H-8.500V0H-17Z', GOLD) + ln('M-8.500 -19H12.500M-8.500 -14H12.500M-8.500 -9H12.500M-8.500 -4.500H12.500M-17 -19H-8.500M-17 -14H-8.500M-8.500 -24V0', .5, PAPER) + sh('M-16.500 -26.500H11.500Q13 -25.200 11.500 -24H-16.500Z', WHITE),
};
