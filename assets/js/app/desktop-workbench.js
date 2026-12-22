import {buildDesktopStudy, normalizeDesktopProfile, exportDesktopStudy, stepDesktopProfile} from '../core/desktop-workbench.js';
import {renderDesktopWheel} from './desktop-wheel.js';
import {readChartLibrary, saveChart, deleteChart, exportChartLibrary, importChartLibrary} from './desktop-library.js';
import {DESKTOP_TOOLS, DESKTOP_CATEGORIES} from '../core/data/desktop-tools.js';
import {mountOfflineLibrary} from './offline-library.js';
import {downloadBlob} from './state.js';
import {previewWorkbenchAction} from '../core/workbench-chat-actions.js';

const $=id=>document.getElementById(id);
const e=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n;};
const clone=x=>JSON.parse(JSON.stringify(x));
const DEG=n=>`${Number(n).toFixed(4)}°`;
const signGlyphs=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
const houseNames={whole:'Whole sign',equal:'Equal',placidus:'Placidus',regiomontanus:'Regiomontanus'};
const aspectColors={Conjunction:'#ecc684',Sextile:'#7ed5b0',Square:'#ff9793',Trine:'#7ac5ee',Opposition:'#c5a3f5'};
const keys=['name','localDate','localTime','timeZone','lat','lon','disambiguation'];
const publicProfile={name:'Greenwich study',localDate:'2026-11-04',localTime:'12:00:00',timeZone:'Etc/UTC',lat:51.4779,lon:0,disambiguation:'reject'};
const copyProfile=p=>Object.fromEntries(keys.map(k=>[k,p[k]]));
function action(text,fn,cls){const n=e('button',text,cls);n.type='button';n.addEventListener('click',fn);return n;}
function download(text,name,type='application/json'){downloadBlob(new Blob([text],{type}),name);}
function factList(rows){const dl=e('dl');for(const[k,v]of rows){const wrap=e('div');wrap.append(e('dt',k),e('dd',v));dl.append(wrap);}return dl;}
function table(headers,rows){const wrapper=e('div',null,'dw-scroll'),t=e('table'),head=e('thead'),hr=e('tr'),body=e('tbody');for(const h of headers){const th=e('th',h);th.scope='col';hr.append(th);}head.append(hr);for(const row of rows){const tr=e('tr');for(const val of row){const td=e('td');td.append(val instanceof Node?val:document.createTextNode(String(val)));tr.append(td);}body.append(tr);}t.append(head,body);wrapper.append(t);return wrapper;}
function sourceLink(source){const a=e('a',source.title);a.href=/^https:\/\//.test(source.url)?source.url:new URL('../../../'+source.url,import.meta.url).href;a.target='_blank';a.rel='noopener noreferrer';return a;}

export function initDesktopWorkbench(){
  const app=$('dw-app');if(!app||app.dataset.initialized)return;app.dataset.initialized='true';
  let profiles={primary:{...publicProfile},secondary:{...publicProfile,name:'Comparison study',localDate:'2027-01-04'}};
  let reference=clone(profiles),study=null,selectedBody='Sun',selectedFrame='primary',selectedAspect=null,view='wheel',editing='primary',entries=[],savedId=null,libraryError=null,sliderTimer=null;
  let revision=0;const contextListeners=new Set();
  const touch=()=>{revision++;for(const fn of contextListeners)fn({revision,state:app.dataset.state});};
  const heldReady=()=>app.dataset.state==='ready'&&study;
  const settings=()=>({mode:$('dw-mode').value,zodiac:$('dw-zodiac').value,system:$('dw-system').value,orb:$('dw-orb').value===''?NaN:Number($('dw-orb').value)});
  const currentAspects=()=>study?.secondary?study.crossAspects:study?.primary.aspects||[];
  const target=()=>settings().mode==='natal'?'primary':'secondary';
  function state(kind,message){app.dataset.state=kind;$('dw-status').textContent=message;for(const id of ['dw-save','dw-export-svg','dw-export-json','dw-print','dw-ai','dw-step-prev','dw-step-next','dw-offset','dw-time-reset','dw-now'])$(id).disabled=kind!=='ready';$('dw-results').setAttribute('aria-busy',String(kind==='loading'));touch();}
  function invalidate(){clearTimeout(sliderTimer);state('stale','Settings changed. Calculate to update the displayed chart and enable exports.');$('dw-secondary-row').hidden=$('dw-mode').value==='natal';}
  function calculation(candidate=profiles){return buildDesktopStudy({...settings(),primary:candidate.primary,secondary:candidate.secondary});}
  function applyStudy(next){study=next;selectedAspect=null;if(!study.secondary)selectedFrame='primary';render();const warnings=[...study.primary.warnings,...(study.secondary?.warnings||[])];state('ready',warnings.length?warnings.join(' '):`Calculated · ${study.primary.dateISO.replace('.000Z','Z')} · ${study.secondary?'two charts, explicit A/B comparison':'12 displayed bodies and points'} · changes stay in this tab.`);}
  function calculate(){clearTimeout(sliderTimer);state('loading','Calculating chart geometry…');try{applyStudy(calculation());return true;}catch(error){state('error',error.message+' Correct the inputs and calculate again.');return false;}}
  function profileContext(p){return `${p.localDate} / ${p.localTime} · ${p.timeZone} · ${p.lat.toFixed(4)}°, ${p.lon.toFixed(4)}°`;}
  function render(){
    for(const frame of ['primary','secondary']){$(`dw-${frame}-name`).textContent=profiles[frame].name;$(`dw-${frame}-context`).textContent=profileContext(profiles[frame]);}
    $('dw-secondary-row').hidden=!study.secondary;
    $('dw-chart-convention').textContent=`${study.inputs.zodiac==='tropical'?'Tropical zodiac':'Indian zodiac (Lahiri)'}, ${houseNames[study.primary.actualSystem]} houses${study.secondary?' / A INNER · B OUTER':''}`;
    $('dw-time-target').textContent=`Moves chart ${study.secondary?'B; chart A stays fixed':'A'} · UTC increments`;
    const frame=study.secondary?'secondary':'primary';
    const days=(Date.parse(study[frame].dateISO)-Date.parse(normalizeDesktopProfile(reference[frame]).dateISO))/86400000;
    $('dw-offset').value=String(Math.max(-365,Math.min(365,Math.round(days))));
    $('dw-offset').setAttribute('aria-valuetext',`${days.toFixed(2)} elapsed days from reference; ${study[frame].dateISO}`);
    $('dw-offset-label').textContent=Math.abs(days)<1e-6?'Reference instant':`${days>=0?'+':''}${days.toFixed(2)} days${Math.abs(days)>365?' · outside slider':''}`;
    drawWheel();renderPositions();renderAspects();renderInspector();renderMethods();
  }
  function drawWheel(){if(!study)return;const active=document.activeElement,body=active?.getAttribute('data-dw-body'),frame=active?.getAttribute('data-dw-frame'),aspect=active?.getAttribute('data-dw-aspect');const options={selectedBody,selectedFrame,selectedAspect,showAspects:$('dw-show-aspects').checked,showHouses:$('dw-show-houses').checked,onSelectBody:selectBody,onSelectAspect:selectAspect};renderDesktopWheel($('dw-chart'),study,options);if(body)$('dw-chart').querySelector(`[data-dw-body="${CSS.escape(body)}"][data-dw-frame="${CSS.escape(frame)}"]`)?.focus({preventScroll:true});else if(aspect)$('dw-chart').querySelector(`[data-dw-aspect="${CSS.escape(aspect)}"]`)?.focus({preventScroll:true});}
  function selectBody(id,frame='primary'){selectedBody=id;selectedFrame=frame;selectedAspect=null;drawWheel();renderInspector();renderAspectList();touch();}
  function selectAspect(a){selectedAspect=a;drawWheel();renderInspector();renderAspectList();touch();}
  function renderInspector(){
    const host=$('dw-inspector');host.replaceChildren();if(!study)return;
    if(selectedAspect){const a=selectedAspect,f=study.primary.bodies.find(x=>x.id===a.from),t=(study.secondary||study.primary).bodies.find(x=>x.id===a.to),sep=Math.abs(((f.lon-t.lon+540)%360)-180);
      const heading=e('div',null,'dw-inspector-heading');heading.append(e('span',a.glyph,'dw-inspector-glyph'));const title=e('div');title.append(e('h3',a.aspect),e('p',`${study.secondary?'A · ':''}${f.name} / ${study.secondary?'B · ':''}${t.name}`));heading.append(title);host.append(heading,factList([['Separation',DEG(sep)],['Exact angle',`${a.angle}°`],['Orb',DEG(a.orb)],['Phase',a.phase==='not-applicable'?'Not applicable':a.phase]]));
      host.append(e('p',`The measured separation lies ${a.orb.toFixed(4)}° from the conventional ${a.angle}° ${a.aspect.toLowerCase()}. The chosen allowance is ${study.inputs.orb}° for every displayed aspect.`,'dw-reading'),e('p',a.phaseMethod,'dw-inspector-source'),e('p','Geometric relationship · A uniform-orb implementation. The angle alone does not establish compatibility or an event outcome.','dw-inspector-source'));return;}
    const frame=study[selectedFrame]||study.primary,b=frame.bodies.find(x=>x.id===selectedBody)||frame.bodies[0];
    const heading=e('div',null,'dw-inspector-heading');heading.append(e('span',b.glyph,'dw-inspector-glyph'));const title=e('div');title.append(e('h3',b.name),e('p',`CHART ${selectedFrame==='secondary'?'B':'A'} · ${b.sign.glyph} ${b.sign.name}`));heading.append(title);host.append(heading);
    host.append(factList([['Position',b.label],['House',`${b.house} · ${houseNames[frame.actualSystem]}`],['Motion',b.retrograde?'Retrograde':'Direct'],['Speed / day',`${b.speed.toFixed(4)}°`]]));
    const p=e('p',null,'dw-reading');p.append(e('strong',`${b.name} in ${b.sign.name}. `),document.createTextNode(`The selected ${study.inputs.zodiac==='tropical'?'tropical':'linear Lahiri sidereal'} longitude is ${DEG(b.lon)}. House ${b.house} is calculated for this observer and the ${houseNames[frame.actualSystem]} convention.`));host.append(p);
    for(const evidence of b.evidence){host.append(e('p',evidence.summary,'dw-reading'),e('p',evidence.limitation,'dw-inspector-source'));const row=e('p',null,'dw-inspector-source');for(const id of evidence.sourceIds){const source=study.sources.find(s=>s.id===id);if(source)row.append(sourceLink(source));}host.append(row);}
    const link=e('a','Read houses, calendar comparisons & timing →');link.href='birth-reading.html';link.target='_blank';link.rel='noopener';link.className='dw-inspector-source';host.append(link);
  }
  function renderPositions(){const host=$('dw-positions');host.replaceChildren();for(const frame of ['primary','secondary']){const s=study[frame];if(!s)continue;host.append(e('h3',`Chart ${frame==='primary'?'A':'B'} · ${s.profile.name}`));host.append(table(['Body','Position','House','° / day','Motion'],s.bodies.map(b=>[action(`${b.glyph} ${b.name}`,()=>selectBody(b.id,frame)),b.label,b.house,b.speed.toFixed(4),b.retrograde?'Retrograde':'Direct'])));host.append(e('h3',`House cusps · ${houseNames[s.actualSystem]}`),table(['House','Cusp'],s.houses.map(h=>[h.house,h.label])));}}
  function renderAspects(){
    const host=$('dw-aspect-grid');host.replaceChildren();const t=e('table',null,'dw-matrix'),head=e('thead'),hr=e('tr'),corner=e('th',study.secondary?'A ↓ / B →':'Body');corner.scope='col';hr.append(corner);
    const rows=study.primary.bodies,cols=(study.secondary||study.primary).bodies,aspects=currentAspects();
    for(const b of cols){const th=e('th',b.glyph);th.scope='col';th.title=b.name;const hidden=e('span',b.name,'dw-visually-hidden');th.append(hidden);hr.append(th);}head.append(hr);t.append(head);const body=e('tbody');
    for(const a of rows){const tr=e('tr'),th=e('th',`${a.glyph} ${a.name}`);th.scope='row';tr.append(th);for(const b of cols){const td=e('td');const hit=aspects.find(x=>(x.from===a.id&&x.to===b.id)||(!study.secondary&&x.from===b.id&&x.to===a.id));if(hit){const btn=action(hit.glyph,()=>selectAspect(hit));btn.style.color=aspectColors[hit.aspect];btn.setAttribute('aria-label',`${a.name} ${hit.aspect} ${b.name}; orb ${hit.orb.toFixed(2)} degrees`);btn.append(e('small',`${hit.orb.toFixed(1)}°`));td.append(btn);}else td.textContent=!study.secondary&&a.id===b.id?'·':'—';tr.append(td);}body.append(tr);}t.append(body);const sc=e('div',null,'dw-scroll');sc.append(t);host.append(sc);renderAspectList();
  }
  function renderAspectList(){const focusKey=document.activeElement?.getAttribute('data-dw-aspect-key');const host=$('dw-aspect-list');host.replaceChildren();const aspects=currentAspects();$('dw-aspect-count').textContent=String(aspects.length);for(const a of aspects.slice(0,8)){const btn=action('',()=>selectAspect(a),'dw-aspect-item');btn.dataset.dwAspectKey=`${a.from}-${a.to}-${a.aspect}`;btn.setAttribute('aria-pressed',String(selectedAspect===a));const glyph=e('span',a.glyph);glyph.style.color=aspectColors[a.aspect];btn.append(glyph,e('span',`${a.from} / ${a.to}`),e('small',`${a.orb.toFixed(2)}°`));btn.title=`${a.aspect}; ${study.secondary?'chart A to chart B':'within chart A'}`;host.append(btn);}if(focusKey)host.querySelector(`[data-dw-aspect-key="${CSS.escape(focusKey)}"]`)?.focus({preventScroll:true});if(!aspects.length)host.append(e('p','No contacts meet this orb. Increase the allowance and calculate to inspect a wider set.','dw-small'));}
  function renderMethods(){const host=$('dw-methods');host.replaceChildren();const ul=e('ul');for(const text of [study.methods.engine,study.methods.frame,study.methods.aspectMethod,study.methods.time,study.methods.displayPrecision,...study.methods.limits])ul.append(e('li',text));for(const s of [study.primary,study.secondary].filter(Boolean)){ul.append(e('li',`${s.profile.name}: ${s.dateISO}; requested ${s.requestedSystem}, actual ${s.actualSystem}; ${s.zodiac==='lahiri'?`ayanamsa ${s.ayanamsa.toFixed(6)}°`:'tropical zero reference'}.`));}host.append(ul);}
  function editProfile(frame,isNew=false){editing=frame;$('dw-profile-heading').textContent=isNew?'New chart A':`Edit chart ${frame==='primary'?'A':'B'}`;const p=isNew?{...profiles.primary,name:'Untitled chart'}:profiles[frame];for(const k of keys)$('dw-profile-'+k).value=p[k];$('dw-profile-error').textContent='';$('dw-profile-dialog').showModal();$('dw-profile-name').focus();$('dw-profile-name').select();$('dw-profile-dialog').dataset.new=String(isNew);}
  function refreshLibrary(){const host=$('dw-library-list');host.replaceChildren();try{entries=readChartLibrary();libraryError=null;$('dw-library-status').textContent=`${entries.length} saved ${entries.length===1?'chart':'charts'} · this browser only`;}catch(error){entries=[];libraryError=error;$('dw-library-status').textContent=error.message;}
    const query=$('dw-library-search').value.trim().toLowerCase(),shown=entries.filter(x=>`${x.name} ${x.profile.localDate}`.toLowerCase().includes(query));
    if(!shown.length){const p=e('p',null,'dw-library-empty');p.append(e('strong',libraryError?'Library unavailable':query?'No matching charts':'A place for your charts.'),document.createTextNode(libraryError?'Calculations and study exports still work.':query?'Try another name or date.':'Start with the public example, or enter a chart of your own. Save it when you are ready.'));host.append(p);}
    for(const item of shown){const row=e('article',null,'dw-library-item');row.dataset.libraryId=item.id;row.append(e('h3',item.name),e('p',`${item.profile.localDate} · ${item.profile.timeZone}`));const actions=e('div');for(const frame of ['primary','secondary'])actions.append(action(`Use as ${frame==='primary'?'A':'B'}`,()=>{const candidate={...profiles,[frame]:clone(item.profile)};if(frame==='secondary'&&settings().mode==='natal')$('dw-mode').value='synastry';try{const next=calculation(candidate);profiles=candidate;reference[frame]=clone(candidate[frame]);if(frame==='primary')savedId=item.id;applyStudy(next);}catch(error){state('error',error.message);}}));actions.append(action('Delete',()=>{if(!confirm(`Delete “${item.name}” from this browser? Export your library first if you need a backup.`))return;try{deleteChart(item.id);if(savedId===item.id)savedId=null;refreshLibrary();}catch(error){$('dw-library-status').textContent=error.message;}}));row.append(actions);host.append(row);}
  }
  function tools(){const query=$('dw-tools-search').value.trim().toLowerCase(),category=$('dw-tools-category').value;const found=DESKTOP_TOOLS.filter(x=>(!category||x.category===category)&&`${x.title} ${x.description} ${x.category}`.toLowerCase().includes(query));const host=$('dw-tools-list');host.replaceChildren();$('dw-tools-count').replaceChildren(document.createTextNode(String(found.length)),e('small','WORKSPACES'));for(const item of found){const a=e('a',null,'dw-tool-link');a.href=item.href;a.target='_blank';a.rel='noopener';a.append(e('span',item.category,'dw-tool-category'),e('strong',item.title+' ↗'),e('p',item.description));host.append(a);}if(!found.length)host.append(e('p','No tools match. Try a shorter phrase or choose all collections.','dw-small'));}
  function navigateTime(amount,unit,useReference=false){if(!heldReady())return;const frame=target();try{const p=stepDesktopProfile(useReference?reference[frame]:profiles[frame],amount,unit),candidate={...profiles,[frame]:copyProfile(p)};const next=calculation(candidate);profiles=candidate;applyStudy(next);}catch(error){render();$('dw-status').textContent=error.message+' The previous chart remains displayed.';}}
  function showPacket(){if(!heldReady())return;const payload=exportDesktopStudy(study);$('dw-ai-packet').value=`Act as a careful astrology study assistant. Use only the attached calculated evidence for chart facts. Identify the declared zodiac, house systems, time zones and aspect convention before interpreting. Separate calculated geometry, attributed traditional rules and modern reflective suggestions. Cite supplied source IDs. Explain conclusions with concise, checkable reasons; do not invent sources or expose private internal reasoning. Do not infer factual life events, health, danger, destiny or relationship outcomes from chart placements. Say when a requested technique needs a separate calculation. End with practical questions the reader can test.\n\nPRIVATE CHART STUDY — review before sharing\n${JSON.stringify(payload,null,2)}`;$('dw-ai-status').textContent='No information has been sent.';$('dw-ai-dialog').showModal();}
  for(const id of ['dw-mode','dw-zodiac','dw-system','dw-orb'])$(id).addEventListener('input',invalidate);
  $('dw-settings').addEventListener('submit',event=>{event.preventDefault();calculate();});
  $('dw-edit-primary').onclick=()=>editProfile('primary');$('dw-edit-secondary').onclick=()=>editProfile('secondary');$('dw-new').onclick=()=>editProfile('primary',true);
  $('dw-profile-form').addEventListener('submit',event=>{event.preventDefault();const raw=Object.fromEntries(keys.map(k=>[k,['lat','lon'].includes(k)?Number($('dw-profile-'+k).value):$('dw-profile-'+k).value]));try{const normalized=copyProfile(normalizeDesktopProfile(raw));const candidate={...profiles,[editing]:normalized};const next=calculation(candidate);profiles=candidate;reference[editing]=clone(normalized);if(editing==='primary')savedId=null;applyStudy(next);$('dw-profile-dialog').close();}catch(error){$('dw-profile-error').textContent=error.message;}});
  for(const dialog of document.querySelectorAll('.dw-dialog')){for(const close of dialog.querySelectorAll('[data-dw-close]'))close.onclick=()=>dialog.close();}
  for(const button of document.querySelectorAll('[data-dw-view]'))button.onclick=()=>{view=button.dataset.dwView;for(const b of document.querySelectorAll('[data-dw-view]'))b.setAttribute('aria-pressed',String(b===button));for(const name of ['wheel','positions','aspects'])$(`dw-${name}-view`).hidden=view!==name;touch();};
  for(const id of ['dw-show-aspects','dw-show-houses'])$(id).onchange=drawWheel;
  $('dw-save').onclick=()=>{if(!heldReady())return;try{const saved=saveChart(study.inputs.primary,savedId?{id:savedId}:{});savedId=saved.id;refreshLibrary();$('dw-library-status').textContent=`Saved “${saved.name}” on this device.`;}catch(error){$('dw-library-status').textContent=error.message;$('dw-status').textContent=error.message;}};
  $('dw-library-search').oninput=refreshLibrary;$('dw-library-export').onclick=()=>{try{download(exportChartLibrary(),'astrology-chart-library.json');$('dw-library-status').textContent='Library exported. The file includes private chart records.';}catch(error){$('dw-library-status').textContent=error.message;}};
  $('dw-library-import').onclick=()=>$('dw-library-file').click();$('dw-library-file').onchange=async()=>{const file=$('dw-library-file').files?.[0];if(!file)return;try{if(file.size>1048576)throw Error('Choose a chart-library JSON file no larger than 1 MiB.');importChartLibrary(await file.text(),{mode:'merge'});refreshLibrary();$('dw-library-status').textContent=`Library imported · ${entries.length} charts. Existing distinct charts were kept.`;}catch(error){$('dw-library-status').textContent=error.message;}finally{$('dw-library-file').value='';}};
  $('dw-export-json').onclick=()=>{if(heldReady())download(JSON.stringify(exportDesktopStudy(study),null,2),'astrology-desktop-study.json');};
  $('dw-export-svg').onclick=()=>{if(!heldReady())return;const svg=$('dw-chart').querySelector('svg').cloneNode(true);svg.setAttribute('xmlns','http://www.w3.org/2000/svg');download(new XMLSerializer().serializeToString(svg),'astrology-desktop-chart.svg','image/svg+xml');};
  $('dw-print').onclick=()=>{if(heldReady())window.print();};$('dw-ai').onclick=showPacket;
  $('dw-ai-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('dw-ai-packet').value);$('dw-ai-status').textContent='Copied. Paste into your chosen assistant only when you are ready to share.';}catch{$('dw-ai-status').textContent='Clipboard access is unavailable. Select the packet and copy manually, or download the text.';}};
  $('dw-ai-download').onclick=()=>download($('dw-ai-packet').value,'private-astrology-study-prompt.txt','text/plain;charset=utf-8');
  $('dw-step-prev').onclick=()=>navigateTime(-1,$('dw-step-unit').value);$('dw-step-next').onclick=()=>navigateTime(1,$('dw-step-unit').value);
  $('dw-offset').addEventListener('input',()=>{clearTimeout(sliderTimer);$('dw-offset-label').textContent=`${Number($('dw-offset').value)>=0?'+':''}${$('dw-offset').value} days · release to calculate`;});
  $('dw-offset').addEventListener('change',()=>navigateTime(Number($('dw-offset').value),'day',true));
  $('dw-time-reset').onclick=()=>{if(!heldReady())return;const frame=target(),candidate={...profiles,[frame]:clone(reference[frame])};try{const next=calculation(candidate);profiles=candidate;applyStudy(next);}catch(error){$('dw-status').textContent=error.message;}};
  $('dw-now').onclick=()=>{if(!heldReady())return;try{const frame=target(),now=new Date();const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:profiles[frame].timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));const p={...profiles[frame],localDate:`${parts.year}-${parts.month}-${parts.day}`,localTime:`${parts.hour}:${parts.minute}:${parts.second}`,disambiguation:'earlier'};if(Math.abs(Date.parse(normalizeDesktopProfile(p).dateISO)-now.getTime())>1000)p.disambiguation='later';const candidate={...profiles,[frame]:p},next=calculation(candidate);profiles=candidate;reference[frame]=clone(p);applyStudy(next);}catch(error){$('dw-status').textContent=error.message;}};
  for(const category of DESKTOP_CATEGORIES){const option=e('option',category);option.value=category;$('dw-tools-category').append(option);}
  $('dw-tools-search').oninput=tools;$('dw-tools-category').onchange=tools;
  $('dw-open-tools').onclick=()=>{$('dw-toolbox').scrollIntoView({block:'start',behavior:'instant'});$('dw-tools-search').focus({preventScroll:true});};
  $('dw-open-offline').onclick=()=>{$('dw-offline').scrollIntoView({block:'start',behavior:'instant'});$('dw-offline').querySelector('button')?.focus({preventScroll:true});};
  const chatBridge={
    getSnapshot(){return{revision,state:app.dataset.state,inputs:study?{...clone(study.inputs),primary:copyProfile(profiles.primary),secondary:copyProfile(profiles.secondary)}:null,reference:clone(reference),selection:{body:selectedBody,frame:selectedFrame},view};},
    previewAction(proposed){if(!heldReady())throw Error('Calculate the current chart settings before preparing an action.');return previewWorkbenchAction({inputs:this.getSnapshot().inputs,reference:clone(reference),revision,action:proposed});},
    applyAction(proposed,expectedRevision){
      if(!heldReady()||expectedRevision!==revision)throw Error('The chart changed after this proposal. Ask again to prepare an action for the current chart.');
      const next=this.previewAction(proposed);
      if(next.openTool){const url=new URL(next.openTool.href,new URL('../../../pages/desktop.html',import.meta.url));window.open(url.href,'_blank','noopener,noreferrer');return next;}
      if(next.recalculate){
        profiles={primary:copyProfile(next.inputs.primary),secondary:next.inputs.secondary?copyProfile(next.inputs.secondary):profiles.secondary};
        for(const key of ['mode','zodiac','system','orb'])$('dw-'+key).value=String(next.inputs[key]);
        if(next.action.type==='set_chart'){reference[next.action.frame]=clone(profiles[next.action.frame]);if(next.action.frame==='primary')savedId=null;}
        applyStudy(next.study);
      }
      if(next.selection)selectBody(next.selection.body,next.selection.frame);
      if(next.view)document.querySelector('[data-dw-view="'+next.view+'"]').click();
      return next;
    },
    subscribe(listener){contextListeners.add(listener);return()=>contextListeners.delete(listener);}
  };
  refreshLibrary();tools();mountOfflineLibrary($('dw-offline'));calculate();
  import('./workbench-chat.js').then(({mountWorkbenchChat})=>mountWorkbenchChat($('dw-chat'),chatBridge)).catch(()=>{$('dw-chat').textContent='The research assistant could not load. Reload to retry; the chart studio remains available.';});
  $('dw-open-chat').onclick=()=>{$('dw-chat').scrollIntoView({block:'start',behavior:'instant'});$('wc-question')?.focus({preventScroll:true});};
  window.addEventListener('storage',event=>{if(event.storageArea===localStorage)refreshLibrary();});
}
