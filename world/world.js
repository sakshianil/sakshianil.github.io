import {PLACES,SHORT_NAMES,START} from './places.js';
import {createFallback} from './fallback.js';
import {createIllustrated,loadCampusImage} from './illustrated.js';
const langFromQuery=new URLSearchParams(location.search).get('lang');
let locale=langFromQuery==='de'?'de':'en';
let state={...START,speed:0}, follow=window.matchMedia('(max-width:520px)').matches, lastNearest=null, activePlace=null, renderer=null;
const visited=new Set(),pressed=new Set();
let canvas=document.getElementById('world-canvas'),stage=document.getElementById('stage');
const panel=document.getElementById('location'), dest=document.getElementById('destinations'), markers=document.getElementById('map-markers');
const status=document.getElementById('status'), nearButton=document.getElementById('nearby'), resetButton=document.getElementById('reset');
const closeButton=document.getElementById('close-location'), continueButton=document.getElementById('continue-drive');
const t=(en,de)=>locale==='de'?de:en;
const keyMap={ArrowUp:'forward',w:'forward',ArrowDown:'reverse',s:'reverse',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
const markersById=new Map(),buttonsById=new Map();
let invalidation=true, previousTime=performance.now(), lastDraw=0,lastfocus=null, campusImage=null, modeBusy=false;
function setStatus(message){if(status.textContent!==message)status.textContent=message}
function bodyText(id,v){document.getElementById(id).textContent=v}
function placeById(id){return PLACES.find(p=>p.id===id)}
function positionFor(place){return renderer?.locationFor?.(place)??{x:place.x,z:place.z}}
function startPosition(){return {...(renderer?.start??START),speed:0}}
function localizedHref(url){if(locale!=='de'||!url.startsWith('../index.html')||url.includes('?lang='))return url;return url.replace('../index.html','../index.html?lang=de')}
function createNavigation(){
  dest.replaceChildren();markers.replaceChildren();markersById.clear();buttonsById.clear();
  PLACES.forEach((place,i)=>{
    const b=document.createElement('button');b.type='button';b.className='dest-button';b.dataset.place=place.id;
    const no=document.createElement('span');no.className='dest-number';no.textContent=place.n;
    const name=document.createElement('span');name.className='dest-name';
    const sm=document.createElement('small');sm.className='dest-kind';
    const ar=document.createElement('span');ar.className='dest-arrow';ar.textContent='›';ar.setAttribute('aria-hidden','true');
    b.append(no,name,ar);name.append(sm);b.addEventListener('click',()=>goToPlace(place,b));
    dest.append(b);buttonsById.set(place.id,b);
    const m=document.createElement('button');m.type='button';m.className='map-marker';m.dataset.placeMarker=place.id;
    m.addEventListener('click',()=>goToPlace(place,m));markers.append(m);markersById.set(place.id,m);
  });
  localizeNavigation();
}
function localizeNavigation(){
 PLACES.forEach((p,i)=>{
  const b=buttonsById.get(p.id),name=b.querySelector('.dest-name');name.replaceChildren(document.createTextNode(p[locale].title));
  let small=document.createElement('small');small.textContent=p[locale].kind;name.append(small);
  const marker=markersById.get(p.id);marker.textContent=SHORT_NAMES[locale][i];marker.setAttribute('aria-label',p[locale].title);
 });
 updateProgress();
}
function setLocale(v){
 locale=v==='de'?'de':'en';document.documentElement.lang=locale;document.title=t("Sakshi's World · Interactive Portfolio","Sakshis Welt · Interaktives Portfolio");
 document.querySelectorAll('[data-en][data-de]').forEach(e=>e.textContent=e.dataset[locale]);
 document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===locale)));
 document.querySelector('.wordmark span').textContent=t('Portfolio / Explore','Portfolio / Erkunden');
 document.querySelector('.read-link').href=locale==='de'?'../index.html?lang=de':'../index.html';
 document.querySelector('.wordmark').href=document.querySelector('.read-link').href;
 canvas.setAttribute('aria-label',t('Interactive driving map. Use the arrow keys to navigate, or choose a destination.','Interaktive Karte. Fahren Sie mit den Pfeiltasten oder wählen Sie einen Ort.'));
 const labels={forward:t('Drive forward','Vorwärts fahren'),reverse:t('Reverse','Rückwärts fahren'),left:t('Turn left','Links lenken'),right:t('Turn right','Rechts lenken')};
 document.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-label',labels[b.dataset.key]));
 closeButton.setAttribute('aria-label',t('Close location','Ort schließen'));
 localizeNavigation();
 if(activePlace)renderPlace(activePlace);updateNearest(true);invalidation=true;
 if(followButton)followButton.textContent=follow?t('Overview','Übersicht'):t('Follow car','Auto folgen');
 if(fullButton)fullButton.textContent=document.querySelector('.world-main').classList.contains('is-full')?t('Show guide','Guide anzeigen'):t('Full world','Vollbildkarte'); updateModeLabel();
}
function updateProgress(){
  bodyText('progress-count',visited.size+' / '+PLACES.length);
  bodyText('map-progress',visited.size+' / '+PLACES.length);
  document.getElementById('progress-fill').style.width=(visited.size/PLACES.length*100)+'%';
  document.querySelector('.progress-track').setAttribute('aria-valuenow',String(visited.size));
  for(const p of PLACES){buttonsById.get(p.id)?.classList.toggle('visited',visited.has(p.id));markersById.get(p.id)?.classList.toggle('visited',visited.has(p.id))}
}
function renderPlace(place){
 let data=place[locale];bodyText('location-icon',place.n);bodyText('location-category',data.kind);bodyText('location-title',data.title);bodyText('location-description',data.description);
 let ev=document.getElementById('location-evidence');ev.replaceChildren();
 for(const x of data.evidence){let p=document.createElement('div');p.className='evidence-line';p.textContent=x;ev.append(p)}
 const links=document.getElementById('location-links');links.replaceChildren();
 for(const [label,url] of data.links){let a=document.createElement('a');a.textContent=label;a.href=localizedHref(url);if(url.startsWith('https:')||url.endsWith('pdf')){a.target='_blank';a.rel='noopener noreferrer'}links.append(a)}
}
function openPlace(place,opener){
 if(!place)return;pressed.clear();state.speed=0;lastfocus=opener||nearButton;activePlace=place;visited.add(place.id);renderPlace(place);panel.hidden=false;updateProgress();closeButton.focus({preventScroll:true});invalidation=true;
}
function goToPlace(place,opener){
 const q=positionFor(place);state.x=q.x;state.z=q.z;state.speed=0;updateNearest(true);openPlace(place,opener);invalidation=true;
}
function closePlace(){
 panel.hidden=true;activePlace=null;invalidation=true;let target=lastfocus;
 if(target?.isConnected&&target.offsetWidth>0)target.focus({preventScroll:true});else canvas.focus({preventScroll:true});
}
closeButton.addEventListener('click',closePlace);continueButton.addEventListener('click',closePlace);
function getNearest(){let nearest=null,dist=Infinity;for(const p of PLACES){let q=positionFor(p);let d=Math.hypot(q.x-state.x,q.z-state.z);if(d<dist){dist=d;nearest=p}}return dist<=3.35?nearest:null;}
function updateNearest(force=false){
 const nearest=getNearest();if(force||nearest?.id!==lastNearest?.id){
  lastNearest=nearest;nearButton.disabled=!nearest;
  nearButton.textContent=nearest?t('Explore ','Erkunden: ')+SHORT_NAMES[locale][PLACES.indexOf(nearest)]:t('Explore nearby','Ort erkunden');
  setStatus(nearest?t('You arrived at ','Sie sind angekommen: ')+nearest[locale].title+t(' · Press E or Explore.',' · E oder Erkunden.'):t('Drive around the campus or choose any destination.','Fahren Sie durch den Campus oder wählen Sie einen Ort.'));
  for(const [id,m] of markersById)m.classList.toggle('near',id===nearest?.id);
 }
 return nearest;
}
nearButton.addEventListener('click',()=>openPlace(getNearest(),nearButton));
resetButton.addEventListener('click',()=>{state=startPosition();pressed.clear();updateNearest(true);invalidation=true;setStatus(t('Car reset. Your discovered projects stay saved for this visit.','Auto zurückgesetzt. Ihre entdeckten Projekte bleiben für diesen Besuch erhalten.'))});
const modeButton=document.createElement('button');modeButton.id='mode';modeButton.textContent=t('3D mode','3D-Modus');modeButton.setAttribute('aria-pressed','false');
document.querySelector('.stage-controls').prepend(modeButton);
modeButton.addEventListener('click',()=>switchMode());
const fullButton=document.createElement('button');fullButton.id='full-world';fullButton.textContent=t('Full world','Vollbildkarte');fullButton.setAttribute('aria-pressed','false');
document.querySelector('.stage-controls').prepend(fullButton);
fullButton.addEventListener('click',()=>{let full=document.querySelector('.world-main').classList.toggle('is-full');fullButton.setAttribute('aria-pressed',String(full));fullButton.textContent=full?t('Show guide','Guide anzeigen'):t('Full world','Vollbildkarte');renderer?.layout();invalidation=true;});
const followButton=document.createElement('button');followButton.id='follow-car';followButton.textContent=follow?t('Overview','Übersicht'):t('Follow car','Auto folgen');followButton.setAttribute('aria-pressed',String(follow));
document.querySelector('.stage-controls').prepend(followButton);
followButton.addEventListener('click',()=>{follow=!follow;renderer?.setFollow(follow);followButton.setAttribute('aria-pressed',String(follow));followButton.textContent=follow?t('Overview','Übersicht'):t('Follow car','Auto folgen');invalidation=true;});
function editing(e){let tag=e.target?.tagName;return ['INPUT','TEXTAREA','SELECT'].includes(tag)||e.target?.isContentEditable||e.ctrlKey||e.metaKey||e.altKey;}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&activePlace){e.preventDefault();closePlace();return}if(e.repeat&&e.key.toLowerCase()==='e')return;if(activePlace||editing(e))return;let key=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(key){e.preventDefault();pressed.add(key);invalidation=true}else if(e.key.toLowerCase()==='e'){let p=getNearest();if(p){e.preventDefault();openPlace(p,nearButton)}}});
window.addEventListener('keyup',e=>{let key=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(key)pressed.delete(key)});
window.addEventListener('blur',()=>{pressed.clear();document.querySelectorAll('.dpad .pressed').forEach(b=>b.classList.remove('pressed'))});
document.querySelectorAll('[data-key]').forEach(button=>{
 const key=button.dataset.key;
 const start=e=>{e.preventDefault();try{button.setPointerCapture(e.pointerId)}catch{}pressed.add(key);button.classList.add('pressed');invalidation=true;};
 const stop=()=>{pressed.delete(key);button.classList.remove('pressed')};
 button.addEventListener('pointerdown',start);
 ['pointerup','pointercancel','lostpointercapture'].forEach(evt=>button.addEventListener(evt,stop));
 button.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();pressed.add(key);button.classList.add('pressed')}});
 button.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();stop()}});
 button.addEventListener('click',e=>e.preventDefault());
});
function clamp(x,min,max){return Math.max(min,Math.min(max,x))}
const BLOCKS=[[-13,-17,2.9,2.9],[13,-17,4.0,3.1],[21,4,3.3,3.6],[11,20,3.6,2.7],[-13,20,3.6,2.8],[-5,0,2.3,2.3]];
function update(dt){
 let desired=pressed.has('forward')?7:pressed.has('reverse')?-4:0;
 if(activePlace)desired=0;
 let accel=desired!==0?9:5;
 state.speed+=clamp(desired-state.speed,-accel*dt,accel*dt);
 let steer=(pressed.has('right')?1:0)-(pressed.has('left')?1:0);
 if(steer&&!activePlace)state.angle+=steer*2.35*dt*(state.speed<-.1?-1:1);
 let moved=false;
 if(Math.abs(state.speed)>.025){
  let x=state.x+Math.sin(state.angle)*state.speed*dt,z=state.z-Math.cos(state.angle)*state.speed*dt;
  const radius=Math.hypot(x,z);
  if(radius>25){x*=25/radius;z*=25/radius}
  let blocked=renderer?.canMove?!renderer.canMove(x,z):BLOCKS.some(([bx,bz,hx,hz])=>Math.abs(x-bx)<hx+.60&&Math.abs(z-bz)<hz+.60);
  if(!blocked){state.x=x;state.z=z;moved=true}else state.speed=0;
 }
 return moved||steer!==0;
}
function updateMarkers(){if(!renderer)return;for(const place of PLACES){const marker=markersById.get(place.id);let q=positionFor(place);let projected=renderer.project(q.x,q.z,1.6);marker.hidden=!projected.visible;marker.style.left=projected.x+'px';marker.style.top=(projected.y-(renderer.kind==='illustrated'?28:12))+'px'}}
function frame(now){
 const dt=Math.min(.05,Math.max(0,(now-previousTime)/1000));previousTime=now;let changed=update(dt),nearest=updateNearest();
 // Render only on changes, capped at 30fps. Idle pages do not consume GPU.
 if(renderer&&(invalidation||changed)&&now-lastDraw>30){renderer.draw(state,nearest);stage.dataset.carX=state.x.toFixed(2);stage.dataset.carZ=state.z.toFixed(2);stage.dataset.carAngle=state.angle.toFixed(3);updateMarkers();lastDraw=now;invalidation=false;}
 requestAnimationFrame(frame);
}
function replaceCanvas(){
 let replacement=canvas.cloneNode(true);canvas.replaceWith(replacement);canvas=replacement;return replacement;
}
function updateModeLabel(){
 const kind=renderer?.kind??'illustrated';
 bodyText('renderer-label',kind==='3d'?t('3D drive mode','3D-Fahrmodus'):kind==='illustrated'?t('Illustrated drive mode','Illustrierte Fahrt'):t('Lightweight driving map','Kompakte Fahrkarte'));
 modeButton.textContent=kind==='3d'?t('Illustrated view','Illustration'):t('Try 3D mode','3D-Modus testen');
 modeButton.setAttribute('aria-pressed',String(kind==='3d'));
}
function installRenderer(r,selected=null){
 renderer=r;stage.dataset.renderer=r.kind;renderer.setFollow(follow);state=startPosition();
 if(selected){let p=positionFor(selected);state.x=p.x;state.z=p.z;}
 updateNearest(true);renderer.layout();renderer.draw(state,getNearest());stage.dataset.carX=state.x.toFixed(2);stage.dataset.carZ=state.z.toFixed(2);updateMarkers();updateModeLabel();invalidation=true;
}
function illustratedOrVector(selected=null){
 replaceCanvas();try{installRenderer(campusImage?createIllustrated(canvas,campusImage):createFallback(canvas),selected)}catch(e){renderer=null;setStatus(t('Graphics unavailable. All destinations can still be opened from the list.','Grafik nicht verfügbar. Alle Orte können über die Liste geöffnet werden.'));}
}
async function switchMode(){
 if(modeBusy)return;modeBusy=true;modeButton.disabled=true;const selected=getNearest();pressed.clear();
 try{
   if(renderer?.kind==='3d'){renderer.dispose();illustratedOrVector(selected);return;}
   // Probe real support once. No external API or unsupported-browser workaround.
   const test=document.createElement('canvas');const context=test.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
   if(!context){setStatus(t('3D rendering is unavailable on this device. The illustrated world is fully interactive.','3D-Darstellung ist auf diesem Gerät nicht verfügbar. Die illustrierte Welt bleibt interaktiv.'));return;}
   const m=await import('./world-renderer.js');
   const oldCanvas=canvas;test.id=oldCanvas.id;test.tabIndex=0;test.setAttribute('aria-label',oldCanvas.getAttribute('aria-label'));oldCanvas.replaceWith(test);canvas=test;
   try{installRenderer(m.create3D(canvas,context),selected);canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();try{renderer?.dispose();}catch{}illustratedOrVector(getNearest());});}
   catch(e){illustratedOrVector(selected);setStatus(t('3D could not be initialized. The illustrated world is available.','3D konnte nicht gestartet werden. Die illustrierte Welt ist verfügbar.'));}
 } finally {modeBusy=false;modeButton.disabled=false;updateModeLabel();}
}
async function initialize(){
 createNavigation();setLocale(locale);
 try{campusImage=await loadCampusImage();installRenderer(createIllustrated(canvas,campusImage));}
 catch(e){illustratedOrVector();}
 if(renderer){window.addEventListener('resize',()=>{renderer?.layout();invalidation=true});new ResizeObserver(()=>{renderer?.layout();invalidation=true}).observe(stage);invalidation=true;}
 requestAnimationFrame(frame);
}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>setLocale(b.dataset.lang)));
initialize();
