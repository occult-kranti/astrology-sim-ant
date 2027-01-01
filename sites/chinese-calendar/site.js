// site.js — what every Chinese Calendar page shares: the frame, and a few ways of saying a date.
import { mountSite, esc, MONTHS, WEEKDAYS, weekday } from '../_kit/kit.js';

export const NAV = [
  { href: 'index.html', label: 'Today', icon: 'sun', line: 'The date, the month and what’s next' },
  { href: 'year.html', label: 'Year', icon: 'ring', line: 'Animal, months, festivals and solar terms' },
  { href: 'convert.html', label: 'Convert', icon: 'swap', line: 'Any date, either way, and your birth animal' },
  { href: 'about.html', label: 'About', icon: 'info', line: 'How the calendar is worked out' },
];
export const NOTE = 'Every date here is calculated on your device from the Sun and Moon, by the rules of China’s national standard for the calendar. Festival days follow from the date; public holidays and days off are set by each government and are not shown.';
export const mount = current => mountSite({ id: 'chinese', name: 'Chinese Calendar', nav: NAV, current, note: NOTE });

export const dateWords = day => `${day.d} ${MONTHS[day.m - 1]} ${day.y}`;
export const dateShort = day => `${day.d} ${MONTHS[day.m - 1].slice(0, 3)}`;
export const weekdayWord = day => WEEKDAYS[weekday(day)];
export const han = text => `<span class="han" lang="zh-Hans">${esc(text)}</span>`;
export const inDays = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`;
export const ANIMAL_YEAR = cycle => `${cycle.element} ${cycle.animal}`;

/** The Moon's face for a phase angle (0 new, 180 full), lit side to the right while it grows. */
export function moonSVG(phase, size = 30) {
  const r = 10, k = Math.cos(phase * Math.PI / 180), waxing = phase < 180, rx = Math.max(0.01, Math.abs(k) * r).toFixed(2);
  const limb = waxing ? 1 : 0, term = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  return `<svg class="moon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" class="moon-dark"/><path class="moon-lit" d="M12 2A${r} ${r} 0 0 ${limb} 12 22A${rx} ${r} 0 0 ${term} 12 2Z"/><circle cx="12" cy="12" r="10" fill="none" class="moon-rim"/></svg>`;
}
