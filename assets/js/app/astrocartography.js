import { ANGLES, BODIES, buildMap, parseMapInstant, splitDateline } from '../core/astrocartography.js';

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

const body=el('ac-body'),form=el('ac-form');
for(const name of BODIES){const item=document.createElement('option');item.value=item.textContent=name;body.append(item);}
el('ac-instant').value=new Date().toISOString().slice(0,16);
function render(event){
  event?.preventDefault();
  const status=el('ac-status'), tracks=el('ac-tracks');
  tracks.replaceChildren();el('ac-table').replaceChildren();
  try{
    const t=parseMapInstant(el('ac-instant').value);
    const [entry]=buildMap(t,[body.value]);
    const enabled=ANGLES.filter(k=>el('ac-'+k).checked);
    for(const k of enabled){
      for(const seg of splitDateline(entry.lines[k])) draw('path',{d:path(seg),stroke:colors[k],'stroke-dasharray':dash[k]},tracks);
      for(const lat of [-60,-30,0,30,60]){
        if (lat<entry.lines[k][0][1]||lat>entry.lines[k].at(-1)[1])continue;
        const lon=k==='MC'||k==='IC'?entry.lines[k][0][0]:entry.lines[k].reduce((a,b)=>Math.abs(a[1]-lat)<Math.abs(b[1]-lat)?a:b)[0];
        const tr=el('ac-table').insertRow();
        [k,(k==='MC'||k==='IC'?lat:entry.lines[k].reduce((a,b)=>Math.abs(a[1]-lat)<Math.abs(b[1]-lat)?a:b)[1]).toFixed(2),lon.toFixed(2)].forEach(v=>{tr.insertCell().textContent=v;});
      }
    }
    status.textContent=entry.name+' at '+t.toISOString()+' • '+enabled.length+' lines shown';
    svg.setAttribute('aria-label',status.textContent);
  }catch(err){status.textContent=err instanceof RangeError?err.message:'Could not calculate the map.';svg.setAttribute('aria-label','No angular lines displayed');}
}
form.addEventListener('submit',render);
body.addEventListener('change',render);
for(const k of ANGLES)el('ac-'+k).addEventListener('change',render);
render();
