// my-chart.js — one birth in plain words. The places are computed by the same
// engine as every other page; the sentences sum up what the old books say each
// planet, sign and house stands for, and are written fresh for this page.
import { mountChrome } from './shared.js';
import { castChart, signOf, skyPosition } from '../core/astro.js';
import { allAspects, aspectBetween } from '../core/aspects.js';
import { essentialDignity } from '../core/dignities.js';
import { DOMICILE } from '../core/data/dignities-data.js';
import { renderChart } from '../core/chart.js';
import { planetDisc, signDisc } from '../core/disc.js';
import { lonColor } from '../core/hue.js';
import { R, esc } from './chrome.js';
import { getMe, birthForm, birthInstant, openMe } from './me.js';
import { sheet } from './sky-now.js';
import { listPersons, downloadSVG } from './state.js';
import { openPlanet, strengthWord } from './planet-card.js';

mountChrome('mychart');
const $ = id => document.getElementById(id), SEVEN = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const MEANS = { Sun: 'your life and your standing', Moon: 'your body, your habits and your moods', Mercury: 'how you think and talk', Venus: 'love, taste and pleasure', Mars: 'drive, effort and quarrels', Jupiter: 'luck, belief and growth', Saturn: 'limits, patience and age', Rising: 'how you come across, and your body' };
const WAY = ['quick and hot', 'steady and down to earth', 'curious and changeable', 'tender and home-loving', 'proud and warm', 'careful and exact', 'fair and sociable', 'deep and stubborn', 'open and restless', 'patient and ambitious', 'independent, and loyal to ideas', 'gentle and easily moved'];
const AREA = ['', 'you yourself', 'money and belongings', 'brothers, sisters, neighbors and letters', 'home, parents and land', 'children and pleasure', 'illness and daily work', 'marriage, partners and rivals', 'loss, wills and other people’s money', 'travel, study and belief', 'work and reputation', 'friends and hopes', 'solitude and hidden troubles'];
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const LINK = { Conjunction: ['stands with', 'They act as one.'], Trine: ['is at an easy angle to', 'They help each other without being asked.'], Sextile: ['is at a friendly angle to', 'They help each other when asked.'], Square: ['is at a hard angle to', 'They pull against each other.'], Opposition: ['stands across from', 'They face each other, and want opposite things.'] };
const the = n => n === 'Sun' || n === 'Moon' ? 'the ' + n : n, The = n => the(n).replace(/^t/, 'T'), cap = s => s[0].toUpperCase() + s.slice(1);
let me = getMe(), mine = true;

const pair = (a, b, la, lb, hard) => { const id = 'g' + a + b + Math.round(la); return `<svg class="mc-pair" viewBox="0 0 150 46" width="150" height="46" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="${lonColor(la)}"/><stop offset="1" stop-color="${lonColor(lb)}"/></linearGradient></defs>${hard ? Array.from({ length: 7 }, (_, i) => `<circle cx="${51 + i * 8}" cy="23" r="2.600" fill="${lonColor(la + (((lb - la + 540) % 360) - 180) * i / 6)}"/>`).join('') : `<rect x="44" y="21" width="62" height="4" fill="url(#${id})"/>`}<g transform="translate(1 1) scale(.69)">${planetDisc(a, la, 64).replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(105 1) scale(.69)">${planetDisc(b, lb, 64).replace(/<\/?svg[^>]*>/g, '')}</g></svg>`; };

function form() {
  $('mc-body').hidden = true; const f = $('mc-form'); f.hidden = false; f.innerHTML = '<h2>When were you born?</h2><div></div><p class="muted">Kept in this browser only. No time? You still get the planets and their signs.</p>';
  birthForm(f.querySelector('div'), { onDone: m => { me = m; mine = true; draw(); scrollTo({ top: 0 }); } });
}
function draw() {
  if (!me) return form();
  $('mc-form').hidden = true; const known = me.timeKnown !== false, at = birthInstant(me), c = castChart(at, me.lat, me.lon), asp = allAspects(c.planets), whose = mine ? 'Your' : `${esc(me.name)}’s`, day = c.isDay;
  const say = n => { const p = c.planets[n], s = signOf(p.lon); return `${cap(MEANS[n].replace(/your/g, mine ? 'your' : 'their').replace('you think and talk', mine ? 'you think and talk' : 'they think and talk'))}, in a way that is ${WAY[s.index]}.${known ? ` It falls in the ${ORD[p.house]} house, the part of the chart for ${AREA[p.house].replace('you yourself', mine ? 'you yourself' : 'the person')}.` : ''}`; };
  const strength = n => { const d = essentialDignity(n, c.planets[n].lon, known ? day : true), f = Math.max(-9, Math.min(9, d.total)); return `<span class="mc-str" title="${strengthWord(d.total)}"><i style="left:${f < 0 ? 50 + f / 9 * 50 : 50}%;width:${Math.abs(f) / 9 * 50}%;background:${lonColor(c.planets[n].lon)}"></i></span><small>${strengthWord(d.total)}</small>`; };
  const big = [['Sun', c.planets.Sun.lon], ['Moon', c.planets.Moon.lon], ...(known ? [['Rising', c.asc]] : [])];
  const close = asp.filter(a => SEVEN.includes(a.from) && SEVEN.includes(a.to)).sort((a, b) => a.orb - b.orb).slice(0, 6);
  const now = new Date(), tr = []; for (const t of SEVEN.filter(n => n !== 'Moon')) { const p = skyPosition(t, now); for (const n of SEVEN) { const a = aspectBetween(t, p, n, c.planets[n]); if (a && a.orb <= 2) tr.push({ t, n, lon: p.lon, ...a }); } } const slow = { Saturn: 0, Jupiter: 1, Mars: 2, Sun: 3, Venus: 4, Mercury: 5 }; tr.sort((a, b) => slow[a.t] - slow[b.t] || a.orb - b.orb);
  let age = now.getFullYear() - +me.date.slice(0, 4); const [, bm, bd] = me.date.split('-').map(Number); if (now.getMonth() + 1 < bm || (now.getMonth() + 1 === bm && now.getDate() < bd)) age--;
  const yh = age % 12 + 1, ys = (signOf(c.asc).index + age) % 12, yr = DOMICILE[ys], people = listPersons();
  const b = $('mc-body'); b.hidden = false; b.innerHTML = `
  <div class="mc-bar"><p>${mine && (!me.name || me.name === 'Me') ? '' : `<b>${esc(me.name)}</b>, `}${new Date(Date.UTC(...me.date.split('-').map((x, i) => i === 1 ? x - 1 : +x))).toLocaleDateString(undefined, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })}${known ? `, ${me.time}` : ', time unknown'}, ${esc(me.place || 'the saved place')}</p><button type="button" class="chiplink" id="mc-edit">${mine ? 'Change' : 'Back to mine'}</button><button type="button" class="chiplink" id="mc-other">Someone else’s</button></div>
  <section class="mc-big">${big.map(([n, l]) => { const s = signOf(l); return `<article>${n === 'Rising' ? signDisc(s.index, 128) : planetDisc(n, l, 128)}<h2>${n} in ${s.name}</h2><p>${n === 'Rising' ? `The sign coming up in the east at that minute. It stands for ${MEANS.Rising.replace(/you come|your/g, x => mine ? x : x === 'your' ? 'their' : 'they come')}: here, ${WAY[s.index]}.` : say(n)}</p></article>`; }).join('')}</section>
  <section class="mc-wheel"><div id="mc-w"></div><div><h2>The whole chart</h2><p>${known ? 'The horizon runs across the middle: what was up is above the line, what was below the ground is veiled.' : 'With no birth time, the signs and planets are right, but the houses and the rising sign are only a guess for noon.'} Solid lines are easy angles, dotted lines are hard ones.</p><p>Tap any planet for its story.</p><p class="bf-go"><button type="button" class="btn ghost" id="mc-save">Save the picture</button><a class="btn ghost" href="${R('pages/sphere.html')}">Any other moment</a></p></div></section>
  <section><h2>Planet by planet</h2><ul class="mc-list">${SEVEN.map(n => { const p = c.planets[n], s = signOf(p.lon); return `<li><button type="button" data-p="${n}">${planetDisc(n, p.lon, 64)}<span><b>${n} in ${s.name}</b>${p.retrograde ? '<em>moving backward</em>' : ''}<span>${say(n)}</span></span><span class="mc-s">${strength(n)}</span></button></li>`; }).join('')}</ul><p class="muted">Strength is Lilly’s count of 1647: a planet gains in signs it rules and loses in the opposite ones. It’s a score for the planet, not for ${mine ? 'you' : 'the person'}.</p></section>
  ${close.length ? `<section><h2>The closest ties</h2><ul class="mc-ties">${close.map(a => `<li>${pair(a.from, a.to, c.planets[a.from].lon, c.planets[a.to].lon, /Square|Opp/.test(a.aspect))}<span><b>${The(a.from)} ${LINK[a.aspect][0]} ${the(a.to)}</b><span>${LINK[a.aspect][1]} ${a.orb < 1 ? 'Nearly exact.' : `${Math.round(a.orb)}° from exact.`}</span></span></li>`).join('')}</ul></section>` : ''}
  <section class="mc-now bleed"><div><h2>Right now</h2>${known && age >= 0 ? `<p><b>${mine ? 'You’re' : 'They’re'} ${age}.</b> By an old count of one house for each year, this is a year of the ${ORD[yh]} house, for ${AREA[yh].replace('you yourself', mine ? 'you yourself' : 'the person')}, and ${the(yr)} is in charge of it.</p>` : ''}${tr.length ? `<ul class="mc-ties">${tr.slice(0, 5).map(a => `<li>${pair(a.t, a.n, a.lon, c.planets[a.n].lon, /Square|Opp/.test(a.aspect))}<span><b>${The(a.t)} in the sky ${LINK[a.aspect][0]} ${mine ? 'your' : 'the birth'} ${a.n}</b><span>${LINK[a.aspect][1]}</span></span></li>`).join('')}</ul>` : '<p>No planet in the sky is close to a planet in the chart today.</p>'}<p class="bf-go"><a class="btn" href="${R('pages/transits.html')}">The next two years</a><a class="btn ghost" href="${R('pages/timelords.html')}">Which planet rules which years</a></p></div></section>
  <section><h2>Go further</h2><ul class="mc-more">${[['pages/book3/nativity.html', 'Lilly’s full judgment', 'The 1647 method, step by step', 'you'], ['pages/trajectory.html', 'A life on one line', 'The chart followed year by year', 'you'], ['pages/synastry.html', 'Two people', 'Your chart against someone else’s', 'you'], ['pages/astrocartography.html', 'Your planets on a map', 'Where on Earth each one was rising', 'you'], ['pages/vedic/index.html', 'The Indian way', 'A different zodiac, and its own rules', 'you'], ['pages/basics.html', 'What do these words mean?', 'The basics from zero', 'learn']].map(([h, t, l, g]) => `<li data-hue="${g}"><a href="${R(h)}"><b>${t}</b><span>${l}</span></a></li>`).join('')}</ul></section>`;
  const svg = () => $('mc-w').querySelector('svg'); renderChart($('mc-w'), c, asp, { size: 600 });
  b.onclick = e => { const p = e.target.closest('[data-p]'), g = e.target.closest('.planet[data-el]'); if (p) openPlanet(p.dataset.p, c); else if (g) openPlanet(g.dataset.el.replace('planet-', ''), c); };
  $('mc-w').onkeydown = e => { const g = e.target.closest('.planet[data-el]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPlanet(g.dataset.el.replace('planet-', ''), c); } };
  $('mc-save').onclick = () => downloadSVG(svg(), 'my-chart.svg');
  $('mc-edit').onclick = () => { if (mine) openMe(); else { me = getMe(); mine = true; draw(); } };
  $('mc-other').onclick = () => { const d = sheet('Someone else’s chart', `${people.length > 1 ? `<div class="sheet-links" id="mo-p">${people.map((p, i) => `<button type="button" class="chiplink" data-i="${i}">${esc(p.name)}</button>`).join('')}</div><h3>Or a new one</h3>` : ''}<div id="mo-f"></div>`, { hue: 'you' });
    const show = m => { me = m; mine = false; d.close(); draw(); scrollTo({ top: 0 }); };
    birthForm(d.querySelector('#mo-f'), { other: true, button: 'Show this chart', onDone: show });
    const l = d.querySelector('#mo-p'); if (l) l.onclick = e => { const p = people[e.target.closest('[data-i]')?.dataset.i]; if (p) show({ name: p.name, date: p.bdate, time: p.btime || '12:00', timeKnown: !!p.btime, offset: +p.boffset || 0, lat: +p.blat, lon: +p.blon, place: p.place || '' }); }; };

}
document.addEventListener('wb:me', e => { if (mine) { me = e.detail; draw(); } });
draw();
