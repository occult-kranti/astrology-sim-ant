import { prepareCoastlines } from '../core/astro-coastlines.js';
import { greatCircleAlignment } from '../core/astro-alignment.js';
import { mountChrome } from './shared.js';
import { ANGLES, BODIES, buildMap, parseMapInstant, splitDateline } from '../core/astrocartography.js';

mountChrome('astrocartography');

const el=id=>document.getElementById(id);
const svg=el('ac-map');
const ns='http://www.w3.org/2000/svg';
const colors=document.documentElement.dataset.uiTheme==='midnight'?{MC:'#d8b160',IC:'#98a5d2',ASC:'#97c09f',DSC:'#dc9ab2',ALIGNMENT:'#d18a63'}:{MC:'#98291b',IC:'#2a4d66',ASC:'#35592f',DSC:'#8b2f55',ALIGNMENT:'#744a08'};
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
const coastlines = prepareCoastlines();
for(const points of coastlines) draw('path',{d:path(points)+'Z'},landscape);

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
let globe = null;
let requestedView = 'flat';
let alignment = null;
const globePanel = el('ac-globe');
const viewStatus = el('ac-view-status');
const flatButton = el('ac-flat-button');
const globeButton = el('ac-globe-button');
const calendarLink = el('ac-calendar-link');
const alignmentForm = el('ac-alignment-form');
const alignmentStatus = el('ac-alignment-status');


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
  calendarLink.hidden = stale || !!error;
  el('ac-calendar-pending').hidden = !calendarLink.hidden;
  el('ac-calendar-date').textContent = applied ? timeLabel(applied) : 'No time applied';
  if(calendarLink.hidden) calendarLink.removeAttribute('href');
  else calendarLink.href = 'calendar-atlas.html?at=' + encodeURIComponent(applied.toISOString());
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
  syncGlobe();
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
  syncGlobe();
}

function syncGlobe(){
  if(!globe||!cached||globePanel.hidden)return;
  const lines=Object.fromEntries(angleToggles.filter(([,toggle])=>toggle.checked).map(([key])=>[key,cached.lines[key]]));
  if(alignment)lines.ALIGNMENT=alignment.points;
  globe.update({lines,colors,grid:gridToggle.checked,land:landToggle.checked});
}
function setView(view){
  const isGlobe=view==='globe';
  el('ac-flat').hidden=isGlobe;globePanel.hidden=!isGlobe;
  flatButton.setAttribute('aria-pressed',String(!isGlobe));
  globeButton.setAttribute('aria-pressed',String(isGlobe));
}
function fallback(){
  requestedView='flat';globe=null;
  el('ac-globe-host').replaceChildren();setView('flat');
  viewStatus.dataset.visible='true';
  viewStatus.textContent='3D is unavailable on this device. The flat map shows the same lines.';
}
flatButton.addEventListener('click',()=>{
  requestedView='flat';setView('flat');viewStatus.dataset.visible='false';viewStatus.textContent='Flat map selected.';
});
globeButton.addEventListener('click',async()=>{
  if(globeButton.disabled)return;
  requestedView='globe';
  globeButton.disabled=true;
  viewStatus.dataset.visible='true';viewStatus.textContent='Loading 3D globe…';
  try{
    const {createAstroGlobe}=await import('./astrocartography-globe.js');
    if(requestedView!=='globe')return;
    setView('globe');
    globe??=createAstroGlobe(el('ac-globe-host'),{land:coastlines,onUnavailable:fallback});
    if(!globe){fallback();return;}
    globe.resize();syncGlobe();
    viewStatus.dataset.visible='false';viewStatus.textContent='3D globe selected.';
  }catch{fallback();}
  finally{globeButton.disabled=false;}
});
const globeActions={
  left:()=>globe.rotate(-12,0),right:()=>globe.rotate(12,0),up:()=>globe.rotate(0,-12),down:()=>globe.rotate(0,12),
  in:()=>globe.zoom(1.18),out:()=>globe.zoom(1/1.18),reset:()=>globe.reset()
};
for(const button of globePanel.querySelectorAll('[data-globe-action]')){
  button.addEventListener('click',()=>{if(globe)globeActions[button.dataset.globeAction]();});
}
function showAlignment(message){
  alignmentStatus.hidden=!message;alignmentStatus.textContent=message;
  const overlay=el('ac-alignment-track');
  overlay.replaceChildren();
  if(alignment)for(const segment of splitDateline(alignment.points))draw('path',{d:path(segment)},overlay);
  syncGlobe();
}
alignmentForm.addEventListener('submit',event=>{
  event.preventDefault();
  const coordinate=id=>el(id).valueAsNumber;
  try{
    alignment=greatCircleAlignment({lat:coordinate('ac-a-lat'),lon:coordinate('ac-a-lon')},{lat:coordinate('ac-b-lat'),lon:coordinate('ac-b-lon')});
    showAlignment('Hypothetical alignment plotted: '+alignment.degrees.toFixed(2)+'° · approximately '+Math.round(alignment.km).toLocaleString('en')+' km.');
  }catch(err){alignment=null;showAlignment(err.message);}
});
el('ac-alignment-clear').addEventListener('click',()=>{alignmentForm.reset();alignment=null;showAlignment('');});
alignmentForm.addEventListener('input',()=>{
  if(alignment){alignment=null;showAlignment('Coordinates changed. Select Plot arc to update the overlay.');}
});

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
