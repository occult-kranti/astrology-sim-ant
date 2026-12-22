// build-cities.mjs — packs the city list of the MIT-licensed npm package
// "city-timezones" into one small text module the site loads when needed.
//   node scripts/build-cities.mjs path/to/cityMap.json
import fs from 'node:fs';
const rows = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), zones = [], out = [], seen = new Set();
const z = t => { let i = zones.indexOf(t); if (i < 0) i = zones.push(t) - 1; return i.toString(36); };
rows.sort((a, b) => (b.pop || 0) - (a.pop || 0));
for (const r of rows) {
  if (!r.timezone || !Number.isFinite(r.lat)) continue;
  const name = r.city.trim(), prov = (r.province || '').trim(), k = `${name}|${prov}|${r.iso2}`; if (seen.has(k)) continue; seen.add(k);
  const plain = (r.city_ascii || '').trim();
  out.push([name, plain && plain !== name ? plain : '', prov === name ? '' : prov, r.iso2 || '', Math.round(r.lat * 100), Math.round(r.lng * 100), z(r.timezone)].join('|'));
}
fs.writeFileSync(new URL('../assets/js/core/data/cities-world.js', import.meta.url), `// ${out.length} cities, largest first: name|plain spelling|region|country|lat x100|lon x100|zone.\n// Built by scripts/build-cities.mjs from the npm package "city-timezones" (MIT licence).\nexport const ZONES = ${JSON.stringify(zones.join(' '))}.split(' ');\nexport const ROWS = ${JSON.stringify(out.join('\n'))}.split('\\n');\n`);
console.log(out.length, zones.length);
