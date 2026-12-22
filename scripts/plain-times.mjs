// The pages write a moment as people read it ("30 Oct 2026, 12:00 UTC"). The exact UTC instant stays
// beside it: in the box's data-exact-time and tooltip (assets/js/app/chrome.js, plainTimes) or in a
// <time datetime>. Browser suites check both halves with these helpers.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const plainInstant = iso => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}, ${iso.slice(11, 16)}${iso.endsWith('Z') ? ' UTC' : ''}`; };
// Every place inside (or on) the element that keeps an exact instant: what it shows and what it keeps.
export const keptInstants = locator => locator.evaluate(el => [el, ...el.querySelectorAll('*')].flatMap(e => [...new Set([...(e.dataset?.exactTime || '').split(' '), e.tagName === 'TIME' ? e.dateTime : ''])].filter(Boolean).map(iso => ({ iso, text: e.textContent, title: e.title || '', time: e.tagName === 'TIME' }))));
export const showsInstant = async (locator, iso) => (await keptInstants(locator)).some(v => v.iso === iso && v.text.includes(plainInstant(iso)) && (v.time || v.title.includes(iso)));
