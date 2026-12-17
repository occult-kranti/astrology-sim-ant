// Apparent geocentric altitude zero at a spherical Earth, not physical visibility.
import { Body, GeoVector, Rotation_EQJ_EQD, RotateVector, EquatorFromVector, SiderealTime } from '../lib/astronomy.js';

export const BODIES = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
export const ANGLES = ['MC','IC','ASC','DSC'];
export const wrapLongitude = x => ((x+180)%360+360)%360-180;
const RAD = Math.PI/180;
const MAX_LAT = 85;

export function angleLines(ra, dec, gst) {
  if (![ra,dec,gst].every(Number.isFinite) || Math.abs(dec)>=90) throw new RangeError('Invalid equatorial coordinates');
  const mc=wrapLongitude(15*(ra-gst)), ic=wrapLongitude(mc+180);
  const cap=Math.min(MAX_LAT,90-Math.abs(dec));
  const result={MC:[[mc,-MAX_LAT],[mc,MAX_LAT]],IC:[[ic,-MAX_LAT],[ic,MAX_LAT]],ASC:[],DSC:[]};
  const n=Math.ceil(cap*4);
  for(let i=0;i<=n;i++){
    const lat=-cap+2*cap*i/n;
    const cosH=Math.max(-1,Math.min(1,-Math.tan(lat*RAD)*Math.tan(dec*RAD)));
    const h=Math.acos(cosH)/RAD;
    result.ASC.push([wrapLongitude(mc-h),lat]);
    result.DSC.push([wrapLongitude(mc+h),lat]);
  }
  return result;
}

export function splitDateline(points) {
  if(!points.length) return [];
  const paths=[[points[0]]];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i], [x0,y0]=points[i-1];
    if(Math.abs(x-x0)>180){
      const edge=x0>0?180:-180, continuous=x+2*edge;
      const yEdge=y0+(y-y0)*(edge-x0)/(continuous-x0);
      paths.at(-1).push([edge,yEdge]);
      paths.push([[-edge,yEdge]]);
    }
    paths.at(-1).push(points[i]);
  }
  return paths;
}

export function parseMapInstant(value) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(value)) throw new RangeError('Enter a UTC date and time.');
  const exact=value.length===16?value+':00':value;
  const instant=new Date(exact+'Z');
  if(!Number.isFinite(+instant)||instant.toISOString().slice(0,19)!==exact||instant.getUTCFullYear()<1800||instant.getUTCFullYear()>2200) throw new RangeError('Use a valid UTC date from 1800 to 2200.');
  return instant;
}

export function buildMap(instant,bodies=BODIES) {
  const gst=SiderealTime(instant), rotation=Rotation_EQJ_EQD(instant);
  return bodies.map(name=>{
    if(!BODIES.includes(name)) throw new RangeError('Unsupported body');
    const eq=EquatorFromVector(RotateVector(rotation,GeoVector(Body[name],instant,true)));
    return {name,ra:eq.ra,dec:eq.dec,gst,lines:angleLines(eq.ra,eq.dec,gst)};
  });
}
