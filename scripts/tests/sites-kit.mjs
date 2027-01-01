// Checks that the small sites under sites/ keep the Workbench's own look and the frame every page here must have.
// Run from the repository root: node scripts/tests/sites-kit.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const kit = readFileSync('sites/_kit/kit.css', 'utf8'), themes = readFileSync('assets/css/site-themes.css', 'utf8');
let n = 0;
// Every color token of the three looks is the Workbench's, value for value.
const tokens = (css, look) => {
  const at = css.indexOf(`html[data-ui-theme="${look}"]`); assert.ok(at >= 0, `${look} look is present`);
  const body = css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
  return Object.fromEntries([...body.matchAll(/(--ui-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim().replace(/\s+/g, ' ')]));
};
for (const look of ['parchment', 'midnight', 'mineral']) {
  const theirs = tokens(themes, look), ours = tokens(kit, look);
  assert.ok(Object.keys(theirs).length >= 10, `${look}: the Workbench defines its colors`);
  for (const [name, value] of Object.entries(theirs)) { assert.equal(ours[name], value, `${look} ${name} matches the Workbench`); n++; }
}
// Every page of every small site loads the look before it paints, the kit, and one script of its own.
for (const site of ['tarot', 'chinese-calendar', 'indian-calendar']) {
  const pages = readdirSync(`sites/${site}`).filter(f => f.endsWith('.html'));
  assert.ok(pages.includes('index.html') && pages.length >= 4, `${site} has its pages`);
  for (const page of pages) {
    const html = readFileSync(`sites/${site}/${page}`, 'utf8');
    assert.ok(html.includes('<script src="../../assets/js/app/appearance-boot.js"></script>') && html.includes('href="../_kit/kit.css"') && /<script type="module" src="[a-z-]+\.js"><\/script>/.test(html), `${site}/${page} loads the look, the kit and its script`);
    assert.equal((html.match(/<main[\s>]/g) || []).length, 1, `${site}/${page} has one main`);
    assert.ok(!/https?:\/\/[^"']*(googleapis|gstatic|cdn|unpkg|jsdelivr)/.test(html), `${site}/${page} loads nothing from another site`);
    n += 3;
    // On a phone a long page opens with chips that jump to its sections: each chip must have somewhere to land.
    const jump = /<nav class="chips scroll jump"[^>]*>(.*?)<\/nav>/s.exec(html);
    for (const [, id] of jump ? jump[1].matchAll(/href="#([a-z-]+)"/g) : []) { assert.ok(html.includes(`id="${id}"`), `${site}/${page}: the chip to #${id} has a section to land on`); n++; }
    // The row of controls under a title is laid out by its order: back, the value, forward, then the rest.
    const ctl = /<(?:div|form) class="ctl [^>]*>(.*?)<\/(?:div|form)>/s.exec(html);
    if (ctl) { const kids = [...ctl[1].matchAll(/<(button|label)\b[^>]*>/g)].map(m => m[1]); assert.deepEqual(kids.slice(0, 3), ['button', 'label', 'button'], `${site}/${page}: controls run back, value, forward`); n++; }
  }
}
// The phone rules the pages lean on are in the kit.
for (const rule of ['.ctl {', '.cal-list {', '.only-phone {', '.not-phone {', '[data-l]::before', '.jump {']) { assert.ok(kit.includes(rule), `kit.css has ${rule}`); n++; }
const frame = readFileSync('sites/_kit/kit.js', 'utf8');
assert.ok(frame.includes("bar.className = 'kb site'") && frame.includes('class="skip skip-link" href="#content"') && frame.includes('<div id="site-nav"><nav class="kb-nav" aria-label="Primary">'), 'the frame carries the names the every-page check looks for'); n++;
console.log(`sites-kit: ${n} checks passed`);
