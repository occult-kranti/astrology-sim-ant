// Integration evidence for the held-chart console and explicit offline library.
// All birth data below is synthetic. This gate never reads saved personal profiles.
import assert from 'node:assert/strict';
import {createServer} from 'node:https';
import {readFile,readdir,mkdir,writeFile,access,mkdtemp,rm} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash,X509Certificate} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const driver='scripts/browser-birth-console.mjs';
const output=resolve(root,process.env.BIRTH_CONSOLE_OUTPUT||'test-results/birth-console');
const sha=b=>createHash('sha256').update(b).digest('hex');
const prefix='/astrology-sim-ant/';
const testHost='127.0.0.2'; // Literal loopback avoids environment proxy routing; not the app's localhost bypass.
const birth={birth:{date:'1990-01-15',timeKnown:true,time:'12:00',timeZone:'Asia/Kolkata',lat:28.6,lon:77.2},asOf:'2026-11-02T06:30:00.000Z',futureYears:3};
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf','.ico':'image/x-icon'};
async function files(dir){const result=[];for(const entry of await readdir(resolve(root,dir),{withFileTypes:true})){if(entry.name.startsWith('.')||entry.name==='node_modules')continue;const path=dir+'/'+entry.name;result.push(...(entry.isDirectory()?await files(path):[path]));}return result;}
async function manifest(){return Object.fromEntries(await Promise.all(['index.html','manifest.webmanifest','sw.js',driver,...await files('assets'),...await files('pages')].sort().map(async path=>[path,sha(await readFile(resolve(root,path)))])));}
await mkdir(output,{recursive:true});let exists=false;try{await access(resolve(output,'receipt.json'));exists=true;}catch{}
assert.ok(!exists,'Use a fresh BIRTH_CONSOLE_OUTPUT; earlier evidence is immutable.');
const before=await manifest();await writeFile(resolve(output,'driver.mjs'),await readFile(resolve(root,driver)));
const pack=JSON.parse(await readFile(resolve(root,'assets/offline-manifest.json'),'utf8'));
const packPaths=new Set(pack.files.map(f=>f.path));
const receipt={schemaVersion:1,startedAt:new Date().toISOString(),environment:{node:process.version},checks:[],failures:[],errors:[],missing:[],externalRequests:[],expectedNetworkFailures:[],screenshots:[],downloads:[],source:{beforeSHA256:sha(JSON.stringify(before))},offlineManifest:{version:pack.version,files:pack.files.length,pages:pack.files.filter(f=>f.path.endsWith('.html')).length,totalBytes:pack.totalBytes,sha256:before['assets/offline-manifest.json']},limits:{physicalDevice:false,screenReader:false,humanUsabilityResearch:false,exhaustiveCases:false,cssZoomIsBrowserZoom:false,evictionResistance:false,providerServicesOffline:false}};
let browser,server,tlsDirectory,origin,base,journey='initialization',downloadCount=0,packDelay=0,canonicalSHA=null;
const served=new Map();
function check(condition,label,detail){receipt.checks.push({journey,label,pass:!!condition,...(detail===undefined?{}:{detail})});assert.ok(condition,label+(detail===undefined?'':': '+JSON.stringify(detail)));}
const serve=async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith(prefix)){res.writeHead(404).end();return;}const path=decodeURIComponent(url.pathname.slice(prefix.length)||'index.html'),file=resolve(root,path);if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}const bytes=await readFile(file);if(packDelay&&packPaths.has(path))await new Promise(done=>setTimeout(done,packDelay));if(res.destroyed)return;served.set(path,(served.get(path)||0)+1);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(bytes);}catch{if(!res.destroyed)res.writeHead(404).end();}};
async function shot(page,name,selector){await page.mouse.move(0,0);if(selector)await page.locator(selector).scrollIntoViewIfNeeded();const bytes=selector?await page.locator(selector).screenshot({animations:'disabled',style:'header.site,.br-jumps,.ob-mobile-nav{visibility:hidden!important}'}):await page.screenshot({animations:'disabled'});const filename=journey+'-'+name+'.png';await writeFile(resolve(output,filename),bytes);receipt.screenshots.push({journey,filename,bytes:bytes.length,sha256:sha(bytes),capture:selector?'Element; external sticky/fixed site chrome hidden only during capture to avoid tall-element compositing overlap':'Unmodified viewport'});}
async function download(page,selector,label){const event=page.waitForEvent('download',{timeout:30000});await page.locator(selector).click();const item=await event;check(await item.failure()===null,label+' native download completes');const bytes=await readFile(await item.path()),compressed=gzipSync(bytes),filename=String(++downloadCount).padStart(2,'0')+'-'+item.suggestedFilename()+'.gz';await writeFile(resolve(output,filename),compressed);receipt.downloads.push({journey,label,filename,bytes:bytes.length,sha256:sha(bytes),compressedBytes:compressed.length,compressedSHA256:sha(compressed)});return bytes;}
async function privateState(page){return page.evaluate(()=>({url:location.href,local:{...localStorage},session:{...sessionStorage}}));}
// The town box fills these; the exact numbers and the zone sit in a fold beside it.
async function openPlace(page){const fold=page.locator('#br-form details',{has:page.locator('#br-zone')});await fold.waitFor();if(!await fold.evaluate(e=>e.open))await fold.locator('summary').click();}
async function fill(page){await openPlace(page);for(const[id,value]of Object.entries({'br-date':birth.birth.date,'br-time':birth.birth.time,'br-zone':birth.birth.timeZone,'br-lat':String(birth.birth.lat),'br-lon':String(birth.birth.lon),'br-asof':'2026-11-02'}))await page.locator('#'+id).fill(value);}
async function ready(page){await page.waitForFunction(()=>!document.querySelector('#br-export-json').disabled&&!document.querySelector('#br-results').hidden&&!!document.querySelector('#br-chart svg'),null,{timeout:120000});}
async function cast(page){await page.locator('#br-form button[type="submit"]').click();await ready(page);}
async function reflow(page,label){const size=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));check(size.scrollWidth<=size.width+2,label+' has no document horizontal overflow',size);}
async function svgState(page){return page.locator('#br-chart svg').evaluate(svg=>{const visible=n=>{for(let e=n;e&&e!==svg.parentElement;e=e.parentElement){const style=getComputedStyle(e);if(style.display==='none'||style.visibility==='hidden')return false;}return true;};return{viewBox:svg.getAttribute('viewBox'),metadata:[...svg.querySelectorAll('metadata')].map(n=>n.textContent),selectedHouse:svg.dataset.bccSelectedHouse,visible:{houses:[...svg.querySelectorAll('.cusp,.cusp-angle,.house-num')].filter(visible).length,aspects:[...svg.querySelectorAll('.aspect-line,.asp-conj-bracket')].filter(visible).length,labels:[...svg.querySelectorAll('.planet-deg')].filter(visible).length},pairs:[...svg.querySelectorAll('[data-pair]')].filter(visible).map(n=>n.dataset.pair),planets:svg.querySelectorAll('[data-el^="planet-"]').length,geometry:[...svg.querySelectorAll('[transform],.cusp-group,.sign-glyph,[data-el^="planet-"]')].map(n=>n.outerHTML).join(''),html:svg.outerHTML};});}
async function cacheState(page){return page.evaluate(async()=>{const result=[];for(const name of await caches.keys()){const cache=await caches.open(name),keys=await cache.keys();result.push({name,urls:keys.map(r=>r.url)});}return result;});}
async function offlineState(page){return page.locator('.offline-library').getAttribute('data-state');}
async function waitOffline(page,state,timeout=120000){const allowed=Array.isArray(state)?state:[state];await page.waitForFunction(states=>{const current=document.querySelector('.offline-library')?.dataset.state;return states.includes(current)||['error','unavailable'].includes(current);},allowed,{timeout});const actual=await offlineState(page);assert.ok(allowed.includes(actual),'Offline state '+actual+': '+await page.locator('[data-offline-status]').innerText());}
async function run(name,width,fn,{workers='block',motion='reduce'}={}){journey=name;const context=await browser.newContext({viewport:{width,height:1000},serviceWorkers:workers,acceptDownloads:true,reducedMotion:motion});const page=await context.newPage();let expectedFailures=false;const controls={expectNetworkFailures:value=>{expectedFailures=value;}};page.on('pageerror',e=>{receipt.errors.push({journey:name,message:e.message});console.error(name+': '+e.message);});page.on('console',message=>{if(message.type()!=='error')return;const entry={journey:name,message:message.text()};if(expectedFailures&&/net::ERR_(INTERNET_DISCONNECTED|ABORTED|FAILED)|Failed to fetch/i.test(entry.message))receipt.expectedNetworkFailures.push(entry);else receipt.errors.push(entry);});context.on('response',response=>{if(response.status()>=400)receipt.missing.push({journey:name,status:response.status(),url:response.url()});});context.on('request',request=>{if(!request.url().startsWith(origin)&&!request.url().startsWith('data:')&&!request.url().startsWith('blob:'))receipt.externalRequests.push({journey:name,url:request.url()});});try{await page.goto(base+'pages/birth-reading.html',{waitUntil:'networkidle',timeout:60000});if(receipt.errors.some(e=>e.journey===name))throw Error('Page initialization raised a runtime error; see the error receipt.');await page.locator('header.site').waitFor();await fn(page,context,controls);}catch(error){receipt.failures.push({journey:name,message:error.message,stack:error.stack});console.error(name+': '+error.message);await shot(page,'failure').catch(()=>{});}finally{packDelay=0;await context.close();}}

async function consoleJourney(page,context){
  const initial=await privateState(page);await fill(page);await cast(page);
  check(await page.locator('.birth-chart-console').count()===1,'One chart console mounts for the calculated reading');
  const canonical=await download(page,'#br-export-json','Canonical synthetic report before console interaction');canonicalSHA=sha(canonical);
  check((await svgState(page)).planets===9,'Held chart retains seven classical planets and both mean lunar nodes');
  await shot(page,'console','.birth-chart-console');
  const frames=[];for(const value of ['tropical-regiomontanus','tropical-whole','sidereal-whole']){await page.locator('[data-bcc-frame]').selectOption(value);check(await page.locator('#br-chart-select').inputValue()===value,'Console frame and retained frame selector agree: '+value);frames.push(sha((await svgState(page)).geometry));}
  check(new Set(frames).size===3,'Three held frame selections produce distinct chart SVGs');
  await page.locator('[data-bcc-frame]').selectOption('tropical-regiomontanus');
  const complete=await svgState(page);check(complete.visible.houses>0&&complete.visible.aspects>0&&complete.visible.labels>0,'Default console draws semantic house, relationship and degree layers');
  for(const layer of ['houses','aspects','labels']){await page.locator('[data-bcc-layer="'+layer+'"]').uncheck();check((await svgState(page)).visible[layer]===0,'Layer toggle hides actual '+layer+' graphics');await page.locator('[data-bcc-layer="'+layer+'"]').check();check((await svgState(page)).visible[layer]>0,'Layer toggle restores actual '+layer+' graphics');}
  await page.locator('[data-bcc-body]').selectOption('Mars');check((await page.locator('[data-bcc-readout]').innerText()).includes('Mars'),'Body selector updates the named held-position readout');
  await page.locator('[data-bcc-focus]').check();const focused=await svgState(page);check(focused.visible.aspects<complete.visible.aspects&&focused.pairs.every(pair=>pair.split(',').includes('Mars')),'Selected-body filter draws only Mars contacts and reduces actual connectors');
  await page.locator('[data-bcc-house]').selectOption('8');check((await page.locator('[data-bcc-house-readout]').innerText()).includes('House 8')&&(await svgState(page)).selectedHouse==='8','House selector exposes and highlights the exact selected house');await page.locator('[data-bcc-pair]').first().click();check((await svgState(page)).visible.aspects===1&&(await page.locator('[data-bcc-pair-detail]').innerText()).includes('Focused pair'),'Pair action isolates one actual connector and opens its numeric evidence');await page.locator('[data-bcc-action="clear-pair"]').click();check((await svgState(page)).visible.aspects===focused.visible.aspects,'Clearing pair focus restores the selected-body contact set');
  await shot(page,'selected','.birth-chart-console');
  await page.locator('[data-bcc-action="open-reading"]').click();check(await page.locator('#br-positions details[data-body="Mars"]').evaluate(e=>e.open&&e.querySelector('summary')===document.activeElement),'Explicit body-reading action opens and focuses the retained full interpretation');
  await page.locator('#br-chart [data-el="planet-Moon"]').focus();await page.keyboard.press('Enter');check(await page.locator('#br-positions details[data-body="Moon"]').evaluate(e=>e.open&&e.querySelector('summary')===document.activeElement),'SVG planet keyboard activation preserves the full-reading flow');
  const defaultView=(await svgState(page)).viewBox;await page.locator('input[data-bcc-zoom]').focus();await page.keyboard.press('End');check((await svgState(page)).viewBox!==defaultView,'Zoom control changes the actual SVG viewing window');
  const beforeOrientation=(await svgState(page)).geometry;await page.locator('select[data-bcc-orientation]').selectOption('aries-top');check((await svgState(page)).geometry!==beforeOrientation,'Orientation selection changes actual chart geometry independently of metadata');
  await page.locator('[data-bcc-action="reset"]').click();check(await page.locator('input[data-bcc-zoom]').inputValue()==='100'&&await page.locator('select[data-bcc-orientation]').inputValue()==='asc-left','Reset restores the documented zoom and orientation');
  check((await svgState(page)).viewBox===defaultView,'Reset restores the original full chart viewport');
  check(canonical.equals(await download(page,'#br-export-json','Canonical synthetic report after console interaction')),'Chart controls preserve canonical report JSON byte for byte');
  const svg=await download(page,'[data-bcc-action="svg"]','Current chart SVG');
  const svgCheck=await page.evaluate(text=>{const doc=new DOMParser().parseFromString(text,'image/svg+xml'),ids=[...doc.querySelectorAll('[id]')].map(n=>n.id),refs=[...text.matchAll(/url\(["']?#([^\s)"']+)["']?\)/g)].map(m=>m[1]);return{parserError:!!doc.querySelector('parsererror'),root:doc.documentElement.localName,metadata:[...doc.querySelectorAll('metadata')].map(n=>n.textContent),missing:refs.filter(id=>!ids.includes(id)),duplicateIds:ids.filter((id,i)=>ids.indexOf(id)!==i),scripts:doc.querySelectorAll('script,foreignObject').length,planets:doc.querySelectorAll('[data-el^="planet-"]').length};},svg.toString());
  check(!svgCheck.parserError&&svgCheck.root==='svg'&&svgCheck.planets===9,'Actual SVG download is a parseable complete chart',svgCheck);
  const exportedView=svgCheck.metadata.map(text=>{try{return JSON.parse(text);}catch{return null;}}).find(value=>value?.kind==='private-birth-chart-view');check(exportedView?.frame==='tropical-regiomontanus'&&exportedView?.selectedBody==='Sun'&&exportedView?.selectedHouse===1&&exportedView?.orientation==='asc-left'&&exportedView?.zoom===100&&exportedView?.instantUTC===JSON.parse(canonical).report.context.instantUTC,'SVG metadata identifies the exact reset view and calculated instant',exportedView);
  check(svgCheck.metadata.length>0&&!svgCheck.missing.length&&!svgCheck.duplicateIds.length&&!svgCheck.scripts,'SVG retains view metadata and resolves all native paint references without scripts',svgCheck);
  const png=await download(page,'[data-bcc-action="png"]','Current chart PNG');check(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&png.readUInt32BE(16)>=600&&png.readUInt32BE(20)>=600,'Actual PNG download has a valid signature and full-resolution dimensions',{width:png.readUInt32BE(16),height:png.readUInt32BE(20),bytes:png.length});
  const pixels=await page.evaluate(async encoded=>{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src='data:image/png;base64,'+encoded;});const canvas=document.createElement('canvas');canvas.width=canvas.height=100;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,100,100);const bytes=ctx.getImageData(0,0,100,100).data,colors=new Set();let opaque=0;for(let i=0;i<bytes.length;i+=4){if(bytes[i+3]>0)opaque++;colors.add(bytes.slice(i,i+4).join(','));}return{colors:colors.size,nontransparent:opaque};},png.toString('base64'));check(pixels.colors>20&&pixels.nontransparent>500,'Decoded native PNG contains painted chart content',pixels);await writeFile(resolve(output,'native-console-export.png'),png);
  const html=await download(page,'#br-export-html','Scriptless static private HTML');check(!/<script\b|<iframe\b|<object\b|<embed\b/i.test(html.toString()),'Private static HTML remains free of executable documents');
  const offline=await context.newPage(),requests=[];offline.on('request',request=>requests.push(request.url()));await offline.setContent(html.toString(),{waitUntil:'networkidle'});check(await offline.locator('svg').count()===1&&await offline.locator('svg [role="button"],svg [tabindex]').count()===0,'Static HTML keeps one complete noninteractive chart');check(!requests.length,'Static HTML does not fetch remote or local assets',requests);await offline.close();
  await reflow(page,'Desktop console');check(JSON.stringify(await privateState(page))===JSON.stringify(initial),'Console interactions add no storage or URL birth state');
  let lateDownloads=0;const late=()=>lateDownloads++;page.on('download',late);
  await page.evaluate(()=>{const original=HTMLCanvasElement.prototype.toBlob;globalThis.__restoreBirthPNG=()=>{HTMLCanvasElement.prototype.toBlob=original;delete globalThis.__restoreBirthPNG;};HTMLCanvasElement.prototype.toBlob=function(callback,...args){return original.call(this,blob=>{globalThis.__releaseBirthPNG=()=>{delete globalThis.__releaseBirthPNG;callback(blob);};},...args);};});
  try{await page.locator('[data-bcc-action="png"]').click();await page.waitForFunction(()=>typeof globalThis.__releaseBirthPNG==='function',null,{timeout:15000});await page.locator('#br-clear').click();await page.evaluate(()=>{globalThis.__restoreBirthPNG();globalThis.__releaseBirthPNG();});await page.waitForTimeout(500);}finally{await page.evaluate(()=>{globalThis.__restoreBirthPNG?.();delete globalThis.__releaseBirthPNG;});page.off('download',late);}check(lateDownloads===0,'Clearing private input cancels an in-flight PNG before its native download');check(await page.locator('.birth-chart-console').count()===0,'Clear destroys the console and all held instrument readouts');
  await fill(page);await cast(page);
  await page.locator('#br-time').fill('12:01');check(await page.locator('#br-results').isHidden()&&await page.locator('#br-export-json').isDisabled()&&await page.locator('#br-chart svg').count()===0,'Input revision removes private chart and disables stale exports');
  await page.locator('#br-clear').click();check(await page.locator('#br-date').inputValue()===''&&await page.locator('#br-lat').inputValue()===''&&await page.locator('#br-chart svg').count()===0,'Clear erases private birth inputs and chart');
  check(JSON.stringify(await privateState(page))===JSON.stringify(initial),'Clear adds no persistent birth record');
}

async function mobileJourney(page,width){await fill(page);await cast(page);await reflow(page,width+'px console');const controls=await page.locator('.birth-chart-console button,.birth-chart-console select,.birth-chart-console input').evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length).map(n=>({tag:n.tagName,type:n.type,height:n.getBoundingClientRect().height,font:parseFloat(getComputedStyle(n).fontSize)})));check(controls.every(n=>n.height>=24)&&controls.filter(n=>n.tag==='SELECT').every(n=>n.font>=16),'Mobile controls retain usable targets and native-select font size',controls);await page.locator('[data-bcc-body]').focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');check((await page.locator('[data-bcc-readout]').innerText()).length>60,'Body selector updates instrument reading from the keyboard');await page.locator('input[data-bcc-zoom]').focus();await page.keyboard.press('End');check(await page.locator('input[data-bcc-zoom]').inputValue()==='220','Zoom range accepts keyboard maximum');await page.locator('[data-bcc-action="reset"]').click();await shot(page,'console','.birth-chart-console');check(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),'Journey exercises reduced-motion preference');if(width===390){await page.setViewportSize({width:640,height:1000});await page.evaluate(()=>document.documentElement.style.zoom='2');/* the page re-measures itself before the next frame is painted */await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await reflow(page,'200% CSS zoom console');await page.locator('select[data-bcc-frame]').scrollIntoViewIfNeeded();await shot(page,'zoom');await page.evaluate(()=>document.documentElement.style.removeProperty('zoom'));}}

async function astroJourney(page, width) {
  await page.goto(base+'pages/astrocartography.html',{waitUntil:'networkidle'});
  await page.locator('header.site').waitFor();
  check(await page.locator('#site-nav nav[aria-label] a[aria-current="page"][href$="astrocartography.html"]').count()===1,'Astrocartography has shared navigation and a current route');
  check(await page.locator('a.skip-link[href="#content"]').count()===1,'Skip link targets the map main landmark');
  const before=await privateState(page);
  const instant=page.locator('#ac-instant'), status=page.locator('#ac-status'), csv=page.locator('#ac-csv');
  await instant.fill('2024-04-08T18:30');
  check(await csv.isDisabled()&&(await status.textContent()).includes('Time changed'),'Pending time retains the prior map and disables export');
  await instant.press('Enter');
  await page.locator('#ac-body').selectOption('Moon');
  check((await status.textContent()).includes('Moon · 2024-04-08 18:30 UTC'),'Known UTC time and body label agree');
  const calendar=page.locator('#ac-calendar-link');
  check(new URL(await calendar.getAttribute('href'),page.url()).searchParams.get('at')==='2024-04-08T18:30:00.000Z','Calendar link carries the applied UTC instant exactly');
  check(await page.locator('#ac-globe-host canvas').count()===0,'Flat map is default; 3D has not created a canvas');
  const globeRequest=page.waitForResponse(response=>response.url().endsWith('/three.module.min.js'));
  await page.getByRole('button',{name:'3D globe'}).click();
  check((await globeRequest).ok(),'Globe loads the pinned local Three.js bundle on demand');
  await page.locator('#ac-globe-host canvas').waitFor();
  check(await page.locator('#ac-flat').isHidden()&&await page.getByRole('button',{name:'3D globe'}).getAttribute('aria-pressed')==='true','Globe replaces the flat view without discarding the active calculation');
  const canvas=page.locator('#ac-globe-host canvas');
  await canvas.evaluate(node=>{
    window.__atlasFrames=[];
    const gl=node.getContext('webgl2');
    node.addEventListener('atlas-render',()=>{
      const bytes=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
      gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      let hash=2166136261, painted=0;
      for(let i=0;i<bytes.length;i+=4){
        hash=Math.imul(hash^bytes[i],16777619);
        hash=Math.imul(hash^bytes[i+1],16777619);
        hash=Math.imul(hash^bytes[i+2],16777619);
        painted+=bytes[i+3]>0;
      }
      window.__atlasFrames.push({hash,painted});
    });
  });
  async function renderedBy(action){
    const count=await page.evaluate(()=>window.__atlasFrames.length);
    await action();
    await page.waitForFunction(n=>window.__atlasFrames.length>n,count);
    return page.evaluate(()=>window.__atlasFrames.at(-1));
  }
  const reset=()=>page.getByRole('button',{name:'Reset view'}).click();
  const first=await renderedBy(reset);
  check(first.painted>0,'Three.js paints real globe pixels');
  const turned=await renderedBy(()=>page.getByRole('button',{name:'Rotate globe right'}).click());
  check(turned.hash!==first.hash,'Globe rotation changes the rendered pixels');
  const restored=await renderedBy(reset);
  check(restored.hash===first.hash,'Globe reset restores the starting camera');
  await page.getByText('Plot a landmark alignment',{exact:true}).click();
  for(const [id,value] of [['#ac-a-lat','20'],['#ac-a-lon','170'],['#ac-b-lat','35'],['#ac-b-lon','-169']])await page.locator(id).fill(value);
  await renderedBy(()=>page.getByRole('button',{name:'Plot arc'}).click());
  check(await page.locator('#ac-alignment-track path').count()===2,'Dateline alignment is separate and split in 2D');
  // The reset camera faces approximately 9°E, not 90°E. Keep this witness
  // near the center to avoid testing a partly occluded limb at mobile size.
  await page.locator('#ac-a-lon').fill('0');
  await page.locator('#ac-b-lon').fill('30');
  await page.waitForFunction(hash=>window.__atlasFrames.at(-1)?.hash===hash,first.hash);
  await page.getByRole('button',{name:'Plot arc'}).click();
  await page.waitForFunction(hash=>window.__atlasFrames.at(-1)?.hash!==hash,first.hash);
  check(await page.locator('#ac-alignment-track path').count()===1,'A visible hypothetical alignment also draws on the globe');
  if(width===1440){await canvas.scrollIntoViewIfNeeded();await shot(page,'globe');}
  await page.getByRole('button',{name:'Flat map',exact:true}).click();
  check(await page.locator('#ac-flat').isVisible()&&await page.locator('#ac-globe').isHidden()&&(await status.textContent()).includes('18:30 UTC'),'Switching back restores the same map, time and angles');
  await page.locator('#ac-alignment-clear').click();
  check(await page.locator('#ac-alignment-track path').count()===0,'Clearing the optional alignment leaves angular layers intact');

  const exactPath=await page.locator('#ac-tracks [data-angle="MC"]').getAttribute('d');
  await instant.fill('2024-04-08T18:30:45');
  await page.getByRole('button',{name:'Apply time'}).click();
  check(await instant.getAttribute('aria-invalid')==='true'&&(await status.textContent()).includes('whole minutes')&&await csv.isDisabled(),'Nonzero seconds cannot produce a map or export with a misleading minute label');
  check(await page.locator('#ac-tracks [data-angle="MC"]').getAttribute('d')===exactPath,'Rejecting seconds preserves the previous map geometry');
  await instant.evaluate(input => { input.value = '2024-04-08T18:30:00'; input.dispatchEvent(new Event('input', {bubbles:true})); });
  await page.getByRole('button',{name:'Apply time'}).click();
  check(!(await csv.isDisabled())&&await instant.inputValue()==='2024-04-08T18:30','Zero seconds normalize to the identical whole-minute result');

  await page.locator('#ac-forward').click();
  check(await instant.inputValue()==='2024-04-08T19:30','One-hour step adjusts exactly in UTC');
  await page.locator('#ac-back').click();
  await instant.fill('');
  await page.getByRole('button',{name:'Apply time'}).click();
  check(await instant.getAttribute('aria-invalid')==='true'&&(await status.textContent()).includes('2024-04-08 18:30 UTC')&&await csv.isDisabled(),'Empty input preserves and identifies the previous map without exporting');
  await instant.fill('2200-12-31T23:59');
  await instant.press('Enter');
  check(await page.locator('#ac-forward').isDisabled(),'Date range guards the one-hour step at upper bound');
  await instant.fill('2024-04-08T18:30');
  await page.getByRole('button',{name:'Apply time'}).click();
  for(const key of ['MC','IC','ASC','DSC'])await page.locator('#ac-'+key).uncheck();
  check(await page.locator('#ac-tracks path').count()===0&&await csv.isDisabled()&&(await status.textContent()).includes('no angles selected'),'All lines off has an explicit empty state');
  await page.getByText('Display settings',{exact:true}).click();
  await page.locator('#ac-grid-toggle').uncheck();
  await page.locator('#ac-land-toggle').uncheck();
  check(await page.locator('#ac-grid').isHidden()&&await page.locator('#ac-land').isHidden(),'Display settings hide the actual SVG grid and land');
  await page.locator('#ac-reset').click();
  check(await page.locator('#ac-grid').isVisible()&&await page.locator('#ac-land').isVisible()&&await page.locator('#ac-tracks path[data-angle="MC"]').count()>0,'Reset restores both layers and angles');
  await page.getByText('Display settings',{exact:true}).click();
  await page.locator('#ac-DSC').uncheck();
  await page.getByText('Inspect sampled coordinates',{exact:true}).click();
  const bytes=await download(page,'#ac-csv','Visible map coordinate CSV');
  const lines=bytes.toString('utf8').trim().split(/\r?\n/);
  check(lines[0]==='utc,body,angle,latitude_deg,longitude_deg'&&lines.length===1+await page.locator('#ac-table tr').count()&&lines.slice(1).every(x=>x.startsWith('2024-04-08T18:30:00.000Z,Moon,')&&!x.includes(',DSC,')),'CSV matches visible samples, UTC, and selected body');
  check(JSON.stringify(await privateState(page))===JSON.stringify(before),'Map calculation and export do not persist or send time through the URL');
  await reflow(page,'Astrocartography at '+width+'px');
  const minTarget=await page.locator('#ac-form button').evaluateAll(nodes=>Math.min(...nodes.map(n=>n.getBoundingClientRect().height)));
  check(minTarget>=44,'Map time controls measure at least 44px');
  await page.evaluate(()=>scrollTo(0,0));await shot(page,'map');
  if(width===320){
    await page.getByRole('link',{name:'View map'}).click();
    check(new URL(page.url()).hash==='#ac-map-heading','Mobile view jump targets the map');
    await shot(page,'map-detail');
    await page.getByRole('link',{name:'Edit time'}).click();
    check(new URL(page.url()).hash==='#ac-controls-heading','Mobile map links back to the time controls');
  }
  await page.getByText('About this page',{exact:true}).click();
  await page.getByRole('link',{name:'Read the calculation method'}).click();
  await page.locator('header.site').waitFor();
  await reflow(page,'Method at '+width+'px');
  if(width===1440)await shot(page,'method');
  await page.getByRole('link',{name:'Return to the map'}).click();
  await page.locator('#ac-map').waitFor();
  check(await page.locator('#ac-map').count()===1,'Method page links back to the calculator');
}

async function astroFallback(page,context){
  await context.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return /^webgl/.test(type)?null:original.call(this,type,...args);
    };
  });
  await page.goto(base+'pages/astrocartography.html',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'3D globe'}).click();
  await page.getByText('3D is unavailable on this device.',{exact:false}).waitFor();
  check(await page.locator('#ac-flat').isVisible()&&await page.locator('#ac-tracks path').count()>0&&await page.locator('#ac-globe-host canvas').count()===0,'Blocked WebGL falls back to a working flat map');
}

async function offlineJourney(page,context,controls){
  const capability=await page.evaluate(()=>({protocol:location.protocol,secureContext:isSecureContext,serviceWorker:typeof navigator.serviceWorker==='object'}));check(capability.protocol==='https:'&&capability.secureContext&&capability.serviceWorker,'HTTPS origin exposes a real secure-context service-worker API',capability);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
  check(await page.evaluate(()=>isSecureContext&&navigator.serviceWorker.controller.scriptURL.endsWith('/astrology-sim-ant/sw.js')),'Real service worker controls the GitHub Pages project subpath');
  const unrelated='awb-'+encodeURIComponent('/other-project/')+'-sentinel';await page.evaluate(async name=>{const cache=await caches.open(name);await cache.put('/unrelated-sentinel',new Response('untouched'));},unrelated);
  await page.locator('[data-offline-action="refresh"]').click();await page.waitForFunction(()=>['idle','ready','cancelled'].includes(document.querySelector('.offline-library')?.dataset.state));
  check(await offlineState(page)!=='ready','Fresh profile does not claim the full library is prepared');
  const initialPrivate=await privateState(page),unvisited='pages/greatworks/agrippa.html';
  const astroMap='pages/astrocartography.html',astroMethod='pages/astrocartography-method.html';
  check(!served.has(astroMap)&&!served.has(astroMethod),'Astrocartography pages were not fetched before offline preparation');
  check(![...served.keys()].includes(unvisited),'Selected offline library page has not been visited or fetched before preparation');
  packDelay=100;controls.expectNetworkFailures(true);await page.locator('[data-offline-action="prepare"]').click();await waitOffline(page,'preparing');await page.waitForFunction(()=>document.querySelector('[data-offline-progress]')?.value>0,null,{timeout:30000});await page.reload({waitUntil:'domcontentloaded',timeout:30000});await waitOffline(page,'preparing',30000);check(await page.locator('[data-offline-action="cancel"]').isEnabled(),'Reload recovers the active download and keeps cancellation available');await page.locator('[data-offline-action="cancel"]').click();await waitOffline(page,['cancelled','idle']);packDelay=0;check(await page.locator('.offline-library').getAttribute('data-complete')==='false','Cancelled download never claims a complete offline pack');
  check(await page.locator('[data-offline-action="prepare"]').isEnabled(),'Interrupted preparation exposes a retry action');check(!(await cacheState(page)).some(c=>c.name.includes('-offline-pack-')),'Cancelled preparation removes the incomplete pack cache');await shot(page,'cancelled','.offline-library');
  await page.locator('[data-offline-action="prepare"]').click();await waitOffline(page,'ready',180000);controls.expectNetworkFailures(false);
  const packed=await cacheState(page),cachedPaths=new Set(packed.filter(c=>c.name.startsWith('awb-'+encodeURIComponent(prefix)+'-')&&c.name.includes('-offline-pack-')).flatMap(c=>c.urls.map(url=>decodeURIComponent(new URL(url).pathname.slice(prefix.length)))));
  const missing=pack.files.filter(file=>!cachedPaths.has(file.path)).map(file=>file.path);check(!missing.length,'Ready pack contains every manifest file',missing);const expectedPages=Object.keys(before).filter(path=>path==='index.html'||path.startsWith('pages/')&&path.endsWith('.html')).sort(),packedPages=pack.files.filter(file=>file.path.endsWith('.html')).map(file=>file.path).sort();check(JSON.stringify(packedPages)===JSON.stringify(expectedPages),'Offline pack covers every actual source-catalogue HTML page exactly',{pages:packedPages.length,files:pack.files.length,bytes:pack.totalBytes});await shot(page,'ready','.offline-library');
  const query='?private-fixture=do-not-cache',queryPage=await context.newPage();await queryPage.goto(base+'pages/birth-reading.html'+query,{waitUntil:'networkidle'});await queryPage.evaluate(async url=>{await fetch(url,{cache:'no-store'});},base+'assets/css/birth-reading.css'+query);await queryPage.close();check((await cacheState(page)).every(c=>c.urls.every(url=>!new URL(url).search)),'Query-bearing private requests are excluded from every project cache');
  check(JSON.stringify(await privateState(page))===JSON.stringify(initialPrivate),'Offline preparation adds no private birth state to local/session storage or URL');
  controls.expectNetworkFailures(true);await context.setOffline(true);const response=await page.goto(base+unvisited,{waitUntil:'networkidle',timeout:30000});check(response?.ok()&&response.fromServiceWorker(),'Previously unvisited page opens from the prepared worker while offline');check(sha(await response.body())===pack.files.find(file=>file.path===unvisited).sha256,'Offline unvisited navigation returns exact manifest-bound page bytes rather than a shell fallback');check((await page.locator('main').innerText()).length>150,'Offline unvisited page contains its actual library prose');await shot(page,'unvisited');
  const mapResponse=await page.goto(base+astroMap,{waitUntil:'networkidle',timeout:30000});
  check(mapResponse?.ok()&&mapResponse.fromServiceWorker(),'Previously unvisited Astrocartography opens offline through the Pages-scoped worker');
  check(sha(await mapResponse.body())===pack.files.find(file=>file.path===astroMap).sha256,'Offline Astrocartography returns its exact packed page');
  await page.locator('#ac-body').selectOption('Moon');
  check((await page.locator('#ac-status').textContent()).includes('Moon')&&await page.locator('#ac-tracks path').count()>0&&await page.locator('#ac-table tr').count()>0,'Offline Astrocartography modules calculate and draw Moon tracks and coordinates');
  await page.locator('#ac-MC').uncheck();
  check((await page.locator('#ac-status').textContent()).includes('3 angles shown'),'Offline map angle control redraws the active tracks');
  const offlineGlobe=page.waitForResponse(response=>response.url().endsWith('/three.module.min.js'));
  await page.getByRole('button',{name:'3D globe'}).click();
  const libraryResponse=await offlineGlobe;
  check(libraryResponse.ok()&&libraryResponse.fromServiceWorker(),'Unvisited Three.js bundle loads offline from the verified pack');
  await page.locator('#ac-globe-host canvas').waitFor();
  check(await page.locator('#ac-globe').isVisible(),'The offline globe renders the held chart');

  const methodResponse=await page.goto(base+astroMethod,{waitUntil:'networkidle',timeout:30000});
  check(methodResponse?.ok()&&methodResponse.fromServiceWorker()&&sha(await methodResponse.body())===pack.files.find(file=>file.path===astroMethod).sha256,'Previously unvisited Astrocartography method page opens offline with exact packed content');
  await page.goto(base+'pages/birth-reading.html',{waitUntil:'networkidle',timeout:30000});const beforeOfflineCast=await privateState(page);await fill(page);await cast(page);check(await page.locator('#br-chart svg').count()===1,'Birth worker calculates a fresh reading with network unavailable');check(JSON.stringify(await privateState(page))===JSON.stringify(beforeOfflineCast),'Offline birth calculation adds no URL or local/session record');
  const offlineBytes=await download(page,'#br-export-json','Freshly computed offline synthetic report'),offlineJSON=JSON.parse(offlineBytes);check(sha(offlineBytes)===canonicalSHA,'Offline fresh computation exactly matches the online canonical report');check(offlineJSON.input.birth.date===birth.birth.date&&offlineJSON.report.calendars.rows.length===32,'Offline computation retains synthetic input and all named calendar variants');
  await page.reload({waitUntil:'networkidle',timeout:30000});check(await page.locator('#br-date').inputValue()===''&&await page.locator('#br-chart svg').count()===0,'Offline reload opens the app without restoring the private birth');await waitOffline(page,'ready');
  const cachePrivate=await cacheState(page);check(cachePrivate.every(c=>c.urls.every(url=>!url.includes(birth.birth.date)&&!url.includes(birth.birth.timeZone)&&!new URL(url).search)),'Cache request keys contain no synthetic birth record or query');
  await context.setOffline(false);controls.expectNetworkFailures(false);await page.locator('[data-offline-action="clear"]').click();await waitOffline(page,'idle');const cleared=await cacheState(page);check(cleared.some(c=>c.name===unrelated&&c.urls.length===1)&&await page.evaluate(async name=>(await (await caches.open(name)).match('/unrelated-sentinel')).text(),unrelated)==='untouched','Clear preserves another workbench scope and its sentinel content');check(!cleared.some(c=>c.name.startsWith('awb-')&&c.urls.some(url=>new URL(url).pathname.endsWith('/'+unvisited))),'Clear removes the prepared library content');
}

try{
  // A real HTTPS test origin works in both full Chrome and CI's headless_shell.
  // Only this ephemeral certificate's public key is allowed through certificate
  // validation; neither ignoreHTTPSErrors nor a blanket TLS-disable flag is used.
  tlsDirectory=await mkdtemp(resolve(tmpdir(),'awb-birth-console-tls-'));
  const keyPath=resolve(tlsDirectory,'key.pem'),certPath=resolve(tlsDirectory,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',keyPath,'-out',certPath,'-sha256','-days','1','-subj','/CN='+testHost,'-addext','subjectAltName=IP:'+testHost],{stdio:'ignore'});
  const key=await readFile(keyPath),cert=await readFile(certPath),publicKey=new X509Certificate(cert).publicKey.export({type:'spki',format:'der'}),spki=createHash('sha256').update(publicKey).digest('base64');
  receipt.environment.tls={protocol:'https:',host:testHost,certificateSHA256:sha(cert),spkiSHA256Base64:spki,trust:'Only the ephemeral test certificate SPKI is allowlisted in this browser process'};
  receipt.environment.browserSelection=process.env.CHROME_PATH?'Explicit CHROME_PATH':'Playwright default headless_shell';
  server=createServer({key,cert},serve);await new Promise(done=>server.listen(0,testHost,done));origin='https://'+testHost+':'+server.address().port;base=origin+prefix;const pkg=await import(process.env.PLAYWRIGHT_PKG?pathToFileURL(resolve(process.env.PLAYWRIGHT_PKG)).href:'playwright');browser=await(pkg.chromium||pkg.default.chromium).launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-certificate-errors-spki-list='+spki]});receipt.browser=browser.version();for(const[name,width,fn,options]of [['console-1440',1440,consoleJourney],['console-320',320,p=>mobileJourney(p,320)],['console-390',390,p=>mobileJourney(p,390)],['offline-1440',1440,offlineJourney,{workers:'allow'}],['astro-1440',1440,p=>astroJourney(p,1440)],['astro-320',320,p=>astroJourney(p,320)],['astro-fallback',390,astroFallback]]){await run(name,width,fn,options);if(receipt.errors.length)break;}}catch(error){receipt.failures.push({journey:'harness',message:error.message,stack:error.stack});}
finally{await browser?.close();if(server){server.closeAllConnections();await new Promise(done=>server.close(done));}if(tlsDirectory){await rm(tlsDirectory,{recursive:true,force:true});if(receipt.environment.tls)receipt.environment.tls.temporaryFilesRemoved=true;}const after=await manifest();receipt.source.afterSHA256=sha(JSON.stringify(after));receipt.source.changedFiles=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(path=>before[path]!==after[path]);for(const[label,detail]of[['Source changed during run',receipt.source.changedFiles],['Runtime errors',receipt.errors],['Missing responses',receipt.missing],['Unexpected external requests',receipt.externalRequests]])if(detail.length)receipt.failures.push({label,detail});receipt.pass=receipt.failures.length===0;receipt.acceptanceEligible=receipt.pass;receipt.checkCount=receipt.checks.length;receipt.completedAt=new Date().toISOString();await writeFile(resolve(output,'source-before.json'),JSON.stringify(before,null,2)+'\n');await writeFile(resolve(output,'source-after.json'),JSON.stringify(after,null,2)+'\n');await writeFile(resolve(output,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({pass:receipt.pass,checks:receipt.checkCount,failures:receipt.failures.map(f=>({label:f.label,journey:f.journey,message:f.message})),receipt:resolve(output,'receipt.json')},null,2));if(!receipt.pass)process.exitCode=1;}
