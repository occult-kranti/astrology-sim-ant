import { mountChrome } from './shared.js';
import { ANGLES, BODIES, buildMap, parseMapInstant, splitDateline } from '../core/astrocartography.js';

mountChrome('astrocartography');

const el=id=>document.getElementById(id);
const svg=el('ac-map');
const ns='http://www.w3.org/2000/svg';
const colors={MC:'#FFD176',IC:'#AAAEFF',ASC:'#6AF0BD',DSC:'#FF94BA'};
const dash={MC:'',IC:'10 4',ASC:'3 4',DSC:'11 4 2 4'};
const x=lon=>lon+180, y=lat=>85-lat;
function draw(tag,attrs,target){
  const node=document.createElementNS(ns,tag);
  for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  target.append(node);
  return node;
}
const path=points=>points.map(([lon,lat],i)=>(i?'L':'M')+x(lon).toFixed(3)+' '+y(lat).toFixed(3)).join(' ');
const grid=el('ac-grid'), landscape=el('ac-land');
for(let lon=-150;lon<=150;lon+=30) draw('path',{d:path([[lon,-85],[lon,85]])},grid);
for(let lat=-60;lat<=60;lat+=30) draw('path',{d:path([[-180,lat],[180,lat]])},grid);
// Original schematic traces: orientation only, not geographic boundary data.
for(const points of [
  [[-168,66],[-143,71],[-113,72],[-82,76],[-61,58],[-53,49],[-67,44],[-79,31],[-81,25],[-97,19],[-84,12],[-78,8],[-91,16],[-105,22],[-121,38],[-128,51],[-148,60]],
  [[-80,10],[-66,12],[-49,1],[-35,-7],[-41,-20],[-55,-29],[-67,-55],[-75,-50],[-74,-22],[-81,-8]],
  [[-74,76],[-55,82],[-23,79],[-18,68],[-44,60],[-53,67]],
  [[-10,36],[-9,44],[6,50],[4,58],[23,71],[57,73],[89,74],[124,73],[160,68],[179,65],[161,55],[142,49],[133,34],[121,22],[107,10],[99,1],[96,18],[82,9],[74,8],[68,23],[56,25],[51,14],[43,13],[35,30],[27,36],[14,38],[2,36]],
  [[-17,15],[-13,29],[0,36],[19,33],[32,31],[44,11],[51,10],[41,-5],[37,-18],[21,-35],[18,-33],[12,-18],[9,4],[-1,5]],
  [[112,-22],[116,-34],[131,-34],[146,-39],[154,-27],[148,-18],[137,-12],[123,-15]],
  [[130,32],[137,34],[145,44],[143,39],[137,32]],[[166,-46],[172,-42],[178,-35],[175,-43]],[[46,-13],[50,-17],[46,-25],[43,-23]]
]) draw('path',{d:path(points)+'Z'},landscape);

const body = el('ac-body');
const form = el('ac-form');
const input = el('ac-instant');
const status = el('ac-status');
const tracks = el('ac-tracks');
const table = el('ac-table');
const download = el('ac-csv');
const gridToggle = el('ac-grid-toggle');
const landToggle = el('ac-land-toggle');
const angleToggles = ANGLES.map(key => [key, el('ac-' + key)]);
const stepControls = [-1, 1].map(delta => [delta, el(delta < 0 ? 'ac-back' : 'ac-forward')]);
let applied = null;
let cached = null;
let points = [];
let error = '';

for (const name of BODIES) body.add(new Option(name, name));
const stamp = date => date.toISOString().slice(0, 16);
const timeLabel = date => stamp(date).replace('T', ' ') + ' UTC';
const shifted = (date, delta) => new Date(+date + delta * 3_600_000);
const withinLimits = date => date.getUTCFullYear() >= 1800 && date.getUTCFullYear() <= 2200;
const pending = () => !applied || input.value !== stamp(applied);

function updateStatus(enabled) {
  const current = applied ? body.value + ' · ' + timeLabel(applied) : 'No map calculated';
  const result = enabled.length ? enabled.length + (enabled.length === 1 ? ' angle' : ' angles') + ' shown' : 'no angles selected';
  const stale = pending();
  status.dataset.state = error ? 'error' : stale ? 'pending' : 'ready';
  status.textContent = error
    ? error + (applied ? ' Showing ' + current + '.' : '')
    : stale ? 'Time changed. Select Apply time. Showing ' + current + '.'
    : current + ' · ' + result;
  svg.setAttribute('aria-label', current + ' · ' + result);
  download.disabled = stale || !!error || !points.length;
  for (const [delta, button] of stepControls) button.disabled = stale || !!error || !withinLimits(shifted(applied, delta));
}

function render() {
  if (!applied) { updateStatus([]); return; }
  if (!cached || cached.name !== body.value || cached.time !== +applied) {
    const [entry] = buildMap(applied, [body.value]);
    cached = { ...entry, time: +applied };
  }
  const enabled = angleToggles.filter(([, input]) => input.checked).map(([key]) => key);
  tracks.replaceChildren();
  table.replaceChildren();
  points = [];
  for (const key of enabled) {
    const line = cached.lines[key];
    for (const segment of splitDateline(line)) {
      draw('path', {d: path(segment), stroke: colors[key], 'stroke-dasharray': dash[key], 'data-angle': key}, tracks);
    }
    for (const latitude of [-60, -30, 0, 30, 60]) {
      if (!line.length || latitude < line[0][1] || latitude > line.at(-1)[1]) continue;
      const [lon, lat] = key === 'MC' || key === 'IC'
        ? [line[0][0], latitude]
        : line.reduce((a, b) => Math.abs(a[1] - latitude) < Math.abs(b[1] - latitude) ? a : b);
      const point = [key, lat.toFixed(2), lon.toFixed(2)];
      points.push(point);
      const row = table.insertRow();
      for (const value of point) row.insertCell().textContent = value;
    }
  }
  el('ac-table-empty').hidden = !!points.length;
  el('ac-coordinate-table').hidden = !points.length;
  updateStatus(enabled);
}

function applyTime() {
  try {
    const date = parseMapInstant(input.value);
    if (date.getUTCSeconds() !== 0) throw new RangeError("Enter whole minutes in UTC, without seconds.");
    applied = date;
    input.value = stamp(date);
    input.removeAttribute('aria-invalid');
    error = '';
    render();
  } catch (err) {
    error = err instanceof RangeError ? err.message : 'Could not calculate the map.';
    input.setAttribute('aria-invalid', 'true');
    updateStatus(angleToggles.filter(([, input]) => input.checked).map(([key]) => key));
    input.focus();
  }
}
function applyDisplay() {
  svg.dataset.grid = gridToggle.checked ? 'on' : 'off';
  svg.dataset.land = landToggle.checked ? 'on' : 'off';
}

form.noValidate = true; // Use the same range and error reporting for keyboard and pointer input.
form.addEventListener('submit', event => { event.preventDefault(); applyTime(); });
input.addEventListener('input', () => {
  input.removeAttribute('aria-invalid');
  error = '';
  updateStatus(angleToggles.filter(([, input]) => input.checked).map(([key]) => key));
});
el('ac-now').addEventListener('click', () => { input.value = stamp(new Date()); applyTime(); });
for (const [delta, button] of stepControls) button.addEventListener('click', () => {
  input.value = stamp(shifted(applied, delta)); applyTime();
});
body.addEventListener('change', render);
for (const [, toggle] of angleToggles) toggle.addEventListener('change', render);
for (const toggle of [gridToggle, landToggle]) toggle.addEventListener('change', applyDisplay);
el('ac-reset').addEventListener('click', () => {
  for (const toggle of [gridToggle, landToggle, ...angleToggles.map(([, input]) => input)]) toggle.checked = true;
  applyDisplay();
  render();
});
download.addEventListener('click', () => {
  if (download.disabled) return;
  const utc = applied.toISOString();
  const rows = ['utc,body,angle,latitude_deg,longitude_deg', ...points.map(point => [utc, body.value, ...point].join(','))];
  const url = URL.createObjectURL(new Blob([rows.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'astrocartography-' + body.value.toLowerCase() + '-' + stamp(applied).replace(':', '') + 'Z.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});
input.value = stamp(new Date());
applyDisplay();
applyTime();
