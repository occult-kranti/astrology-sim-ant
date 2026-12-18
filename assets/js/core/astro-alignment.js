// A hypothetical landmark alignment: shortest great-circle arc on a sphere.
// This does not model an energy field, historical connection or navigation route.
const rad = Math.PI / 180;
const degrees = 1 / rad;
function vector({ lat, lon }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    throw new RangeError('Use latitude −90° to 90° and longitude −180° to 180°.');
  }
  const p = lat * rad, l = lon * rad;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}
export function greatCircleAlignment(from, to) {
  const a = vector(from), b = vector(to);
  const dot = a.reduce((sum, x, i) => sum + x * b[i], 0);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  if (angle < 1e-7) throw new RangeError('Choose two distinct points.');
  if (Math.PI - angle < 1e-7) throw new RangeError('Opposite points do not define a unique shortest arc.');
  const n = Math.ceil(angle * degrees), divisor = Math.sin(angle);
  const points = Array.from({length:n+1}, (_,i) => {
    const p = Math.sin(angle * (1-i/n)) / divisor, q = Math.sin(angle * i/n) / divisor;
    const [x,y,z] = a.map((x,j)=>p*x+q*b[j]);
    const lon = Math.atan2(y,x) * degrees;
    return [((lon+180)%360+360)%360-180, Math.atan2(z,Math.hypot(x,y))*degrees];
  });
  return {points, degrees:angle*degrees, km:6371.0088*angle};
}
