// site.js — what every Indian Calendar page shares: the frame, the place, and ways of saying a time.
import { mountSite, esc, icon, toast, $, MONTHS, WEEKDAYS, weekday } from '../_kit/kit.js';
import { civilDay } from './engine.js';

export const NAV = [
  { href: 'index.html', label: 'Today', icon: 'sun', line: 'The day’s tithi, nakshatra, sunrise and hours' },
  { href: 'year.html', label: 'Year', icon: 'ring', line: 'The lunar months and the Sun’s twelve signs' },
  { href: 'festivals.html', label: 'Festivals', icon: 'cal', line: 'When each festival’s tithi falls' },
  { href: 'about.html', label: 'About', icon: 'info', line: 'How the calendar is worked out' },
];
export const NOTE = 'Everything here is calculated on your device from the Sun and Moon for the place you choose, with the Lahiri ayanamsa. Printed almanacs can differ by a minute or two, and families and regions keep some days by their own rules.';
export const mount = current => mountSite({ id: 'indian', name: 'Indian Calendar', nav: NAV, current, note: NOTE });

// ---- the place ------------------------------------------------------------------------------
const K = 'Asia/Kolkata';
export const CITIES = [
  ['New Delhi', 'India', 28.6139, 77.209, K], ['Mumbai', 'India', 19.076, 72.8777, K], ['Kolkata', 'India', 22.5726, 88.3639, K], ['Chennai', 'India', 13.0827, 80.2707, K],
  ['Bengaluru', 'India', 12.9716, 77.5946, K], ['Hyderabad', 'India', 17.385, 78.4867, K], ['Ahmedabad', 'India', 23.0225, 72.5714, K], ['Pune', 'India', 18.5204, 73.8567, K],
  ['Jaipur', 'India', 26.9124, 75.7873, K], ['Lucknow', 'India', 26.8467, 80.9462, K], ['Varanasi', 'India', 25.3176, 82.9739, K], ['Ujjain', 'India', 23.1765, 75.7885, K],
  ['Patna', 'India', 25.5941, 85.1376, K], ['Bhopal', 'India', 23.2599, 77.4126, K], ['Chandigarh', 'India', 30.7333, 76.7794, K], ['Amritsar', 'India', 31.634, 74.8723, K],
  ['Haridwar', 'India', 29.9457, 78.1642, K], ['Nagpur', 'India', 21.1458, 79.0882, K], ['Surat', 'India', 21.1702, 72.8311, K], ['Guwahati', 'India', 26.1445, 91.7362, K],
  ['Bhubaneswar', 'India', 20.2961, 85.8245, K], ['Kochi', 'India', 9.9312, 76.2673, K], ['Thiruvananthapuram', 'India', 8.5241, 76.9366, K], ['Madurai', 'India', 9.9252, 78.1198, K],
  ['Kathmandu', 'Nepal', 27.7172, 85.324, 'Asia/Kathmandu'], ['Colombo', 'Sri Lanka', 6.9271, 79.8612, 'Asia/Colombo'], ['Dhaka', 'Bangladesh', 23.8103, 90.4125, 'Asia/Dhaka'],
  ['Dubai', 'UAE', 25.2048, 55.2708, 'Asia/Dubai'], ['Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'], ['Kuala Lumpur', 'Malaysia', 3.139, 101.6869, 'Asia/Kuala_Lumpur'],
  ['Hong Kong', 'China', 22.3193, 114.1694, 'Asia/Hong_Kong'], ['Tokyo', 'Japan', 35.6762, 139.6503, 'Asia/Tokyo'],
  ['London', 'UK', 51.5074, -0.1278, 'Europe/London'], ['Paris', 'France', 48.8566, 2.3522, 'Europe/Paris'], ['Berlin', 'Germany', 52.52, 13.405, 'Europe/Berlin'], ['Amsterdam', 'Netherlands', 52.3676, 4.9041, 'Europe/Amsterdam'],
  ['New York', 'USA', 40.7128, -74.006, 'America/New_York'], ['Toronto', 'Canada', 43.6532, -79.3832, 'America/Toronto'], ['Chicago', 'USA', 41.8781, -87.6298, 'America/Chicago'],
  ['Houston', 'USA', 29.7604, -95.3698, 'America/Chicago'], ['Los Angeles', 'USA', 34.0522, -118.2437, 'America/Los_Angeles'], ['San Francisco', 'USA', 37.7749, -122.4194, 'America/Los_Angeles'],
  ['Vancouver', 'Canada', 49.2827, -123.1207, 'America/Vancouver'], ['Port of Spain', 'Trinidad', 10.6549, -61.5019, 'America/Port_of_Spain'], ['Georgetown', 'Guyana', 6.8013, -58.1551, 'America/Guyana'],
  ['Johannesburg', 'South Africa', -26.2041, 28.0473, 'Africa/Johannesburg'], ['Durban', 'South Africa', -29.8587, 31.0218, 'Africa/Johannesburg'], ['Nairobi', 'Kenya', -1.2921, 36.8219, 'Africa/Nairobi'],
  ['Port Louis', 'Mauritius', -20.1609, 57.5012, 'Indian/Mauritius'], ['Sydney', 'Australia', -33.8688, 151.2093, 'Australia/Sydney'], ['Melbourne', 'Australia', -37.8136, 144.9631, 'Australia/Melbourne'],
  ['Auckland', 'New Zealand', -36.8485, 174.7633, 'Pacific/Auckland'], ['Suva', 'Fiji', -18.1416, 178.4419, 'Pacific/Fiji'],
].map(([name, country, lat, lon, timeZone]) => ({ name, country, lat, lon, timeZone }));

const browserZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || K; } catch { return K; } };
const validPlace = p => p && typeof p.name === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && typeof p.timeZone === 'string' && zoneWorks(p.timeZone);
function zoneWorks(timeZone) { try { new Intl.DateTimeFormat('en', { timeZone }); return true; } catch { return false; } }
/** The place to work for: one named in the link, else the one kept on this device, else a city in this device's time zone. */
export function getPlace() {
  const named = new URLSearchParams(location.search).get('p');
  if (named) { const city = CITIES.find(c => c.name.toLowerCase() === named.toLowerCase()); if (city) return city; }
  try { const kept = JSON.parse(localStorage.getItem('ic:place') || 'null'); if (validPlace(kept)) return kept; } catch { /* fall through */ }
  const zone = browserZone();
  return CITIES.find(c => c.timeZone === zone) || CITIES[0];
}
export function keepPlace(place) { try { localStorage.setItem('ic:place', JSON.stringify(place)); } catch { /* not kept */ } }

/** The place button and its chooser. Calls back with the new place. */
export function placeChooser(button, current, onChange) {
  const dialog = document.createElement('dialog');
  dialog.className = 'place-dlg'; dialog.setAttribute('aria-labelledby', 'place-title');
  dialog.innerHTML = `<form method="dialog" class="place-top"><h2 id="place-title">Choose a place</h2><button class="kb-btn" aria-label="Close">${icon('x')}</button></form>
    <p class="muted small">Sunrise, and so the whole day, depends on where you are.</p>
    <label class="field"><span>Find a city</span><input type="search" id="place-find" autocomplete="off" placeholder="Mumbai, London, New York"></label>
    <button type="button" class="btn ghost sm" id="place-here">${icon('pin')} Use where I am</button>
    <ul id="place-list"></ul>`;
  document.body.append(dialog);
  const list = $('#place-list', dialog), find = $('#place-find', dialog);
  const draw = () => {
    const q = find.value.trim().toLowerCase(), hits = CITIES.filter(c => !q || c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q));
    list.innerHTML = hits.map(c => `<li><button type="button" data-city="${esc(c.name)}"${c.name === current.name ? ' aria-current="true"' : ''}><b>${esc(c.name)}</b><span>${esc(c.country)}</span></button></li>`).join('') || '<li class="muted">No city by that name here. Try a larger city near you, or use where you are.</li>';
  };
  const choose = place => { current = place; keepPlace(place); dialog.close(); paint(); onChange(place); };
  const paint = () => { button.innerHTML = `${icon('pin')}<span>${esc(current.name)}</span>`; button.setAttribute('aria-label', `Place: ${current.name}. Change place`); };
  button.addEventListener('click', () => { find.value = ''; draw(); dialog.showModal(); });
  find.addEventListener('input', draw);
  list.addEventListener('click', e => { const b = e.target.closest('[data-city]'); if (b) choose(CITIES.find(c => c.name === b.dataset.city)); });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  $('#place-here', dialog).addEventListener('click', () => {
    if (!navigator.geolocation) { toast('This browser can’t share a location. Pick a city instead.'); return; }
    navigator.geolocation.getCurrentPosition(
      pos => choose({ name: 'My location', country: '', lat: Math.round(pos.coords.latitude * 1e4) / 1e4, lon: Math.round(pos.coords.longitude * 1e4) / 1e4, timeZone: browserZone() }),
      () => toast('Couldn’t read your location. Pick a city instead.'), { maximumAge: 600000, timeout: 10000 });
  });
  paint();
}

// ---- saying dates and times ------------------------------------------------------------------
const h23 = (() => { try { return /^h2/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle || ''); } catch { return false; } })();
const clocks = new Map();
/** A clock time at the place, such as 7:15 AM. */
export function clock(date, timeZone) {
  if (!date) return 'none';
  if (!clocks.has(timeZone)) clocks.set(timeZone, new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', ...(h23 ? { hourCycle: 'h23' } : { hour12: true }) }));
  return clocks.get(timeZone).format(date);
}
export const dateWords = day => `${day.d} ${MONTHS[day.m - 1]} ${day.y}`;
export const dateShort = day => `${day.d} ${MONTHS[day.m - 1].slice(0, 3)}`;
export const weekdayWord = day => WEEKDAYS[weekday(day)];
/** A time with its date when it is not on the day being read: 3:03 AM, 15 Jan. */
export function when(date, timeZone, day) {
  const c = civilDay(date, timeZone);
  return day && c.y === day.y && c.m === day.m && c.d === day.d ? clock(date, timeZone) : `${clock(date, timeZone)}, ${dateShort(c)}`;
}
/** A date and time in full: Sun 8 Nov, 11:28 AM. */
export function moment(date, timeZone) { const c = civilDay(date, timeZone); return `${WEEKDAYS[weekday(c)].slice(0, 3)} ${dateShort(c)}, ${clock(date, timeZone)}`; }
export const span = ms => { const m = Math.round(ms / 60000); return `${Math.floor(m / 60)} h ${m % 60} min`; };
export const deva = text => `<span class="deva" lang="sa">${esc(text)}</span>`;
export const inDays = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`;

/** The Moon's face for a phase angle (0 new, 180 full), lit side to the right while it grows. */
export function moonSVG(phase, size = 30) {
  const r = 10, k = Math.cos(phase * Math.PI / 180), waxing = phase < 180, rx = Math.max(0.01, Math.abs(k) * r).toFixed(2);
  const limb = waxing ? 1 : 0, term = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  return `<svg class="moon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" class="moon-dark"/><path class="moon-lit" d="M12 2A${r} ${r} 0 0 ${limb} 12 22A${rx} ${r} 0 0 ${term} 12 2Z"/><circle cx="12" cy="12" r="10" fill="none" class="moon-rim"/></svg>`;
}
export const moonName = phase => phase < 6 || phase > 354 ? 'New moon' : phase < 84 ? 'Waxing crescent' : phase < 96 ? 'First quarter' : phase < 174 ? 'Waxing gibbous' : phase < 186 ? 'Full moon' : phase < 264 ? 'Waning gibbous' : phase < 276 ? 'Last quarter' : 'Waning crescent';
