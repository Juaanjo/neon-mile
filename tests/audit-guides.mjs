// Run with Node 22+ and Chrome. The temporary browser profile never uses saved visits.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const start = new URL(process.argv[2] || new URL('../index.html', import.meta.url));
start.hash = '';
const chrome = process.env.ATLAS_CHROME || [
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(existsSync);
assert(chrome, 'Indica la ruta de Chrome con ATLAS_CHROME.');
const profile = await mkdtemp(join(tmpdir(), 'atlas-guide-audit-'));
const processChrome = spawn(chrome, [
 '--headless','--disable-gpu','--allow-file-access-from-files','--remote-debugging-port=0',
 '--user-data-dir=' + profile,'about:blank'
], {stdio:['ignore','ignore','pipe']});
const finished = new Promise(resolve => processChrome.once('close',resolve));
const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
let socket;

function catalog() {
 // Build the expected guide membership from the raw sources, independently of the rendered guides.
 const districts = new Set(('Allied Crystal,Balsero,Bayside,Crosstown,Downtown,La Perle,Little Cuba,' +
  'Ocean Beach,Peacock Bay,Rockridge,Salton,Shoreline,Southside,Stockyard,Tequesta,Tequesta Retreat,' +
  'Vice Decor District,Washington Beach').split(','));
 const aliases = {
  'vice city':'Vice City','y vice beach':'Vice Beach','stafish island':'Starfish Island',
  'port gellhorn international raceway':'Gellhorn International Raceway','decor district':'Vice Decor District'
 };
 const slug = s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const membership = {};
 function add(id, category, x, y, area, objective) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x<0 || y<0 || x>=1024 || y>=1024) return;
  const parts = area.split(',').map(p=>p.trim()).filter(Boolean);
  for (const [index, raw] of parts.entries()) {
   const name = aliases[raw.toLowerCase()] || raw;
   if (name==='Leonida' || (index!==parts.length-1 && !districts.has(name))) continue;
   (membership[slug(name)] ||= {places:{},goals:{}})[objective ? 'goals' : 'places'][id] = category;
  }
 }
 for(const [id,name,category,wx,wy,full] of window.LEONIDA_LANDMARKS) {
  const area = full===name ? '' : full?.startsWith(name+', ') ? full.slice(name.length+2) :
   full?.split(', ').slice(1).join(', ') || '';
  if (Number.isFinite(wx) && Number.isFinite(wy)) add(id,category,(16384+wx)/32,(16384-wy)/32,area,false);
 }
 for(const {id,category,x,y,area} of [...window.LEONIDA_COMMUNITY_OBJECTIVES,...window.LEONIDA_GAME_LOCATIONS])
  add(id,category,x,y,area||'',category!=='bus-stop');
 return membership;
}

async function guideSnapshot() {
 const byId = id=>document.getElementById(id);
 const number = id=>Number(byId(id).textContent.split(' ')[0]);
 const rows = selector=>[...document.querySelectorAll(selector+' details[data-guide-category]')].map(group=>({
  category:group.dataset.guideCategory,
  open:group.open,
  count:Number(group.querySelector('[data-objective-count]').textContent.match(/\/(\d+)/)?.[1]),
  entries:[...group.querySelectorAll('li input[type=checkbox]')].map(input=>({
   id:input.value,href:input.closest('li').querySelector('a').getAttribute('href')
  })),
  maps:[...group.querySelectorAll('.guide-layer-link')].map(a=>({
   href:a.getAttribute('href'),count:Number(a.textContent.match(/· (\d+) puntos/)?.[1])
  }))
 }));
 const cover=byId('guideHero');
 let photo = null;
 if(!cover.hidden){
  let loaded = true;
  await Promise.race([cover.decode(),new Promise((_,reject)=>setTimeout(reject,3500))]).catch(()=>loaded=false);
  const frame = cover.getBoundingClientRect();
  photo = {loaded,src:cover.getAttribute('src'),alt:cover.alt,fit:getComputedStyle(cover).objectFit,
   isPortrait:cover.naturalWidth<cover.naturalHeight,width:frame.width,height:frame.height,
   within:frame.left>=0 && frame.right<=innerWidth+1};
 }
 return {
  total:number('guideTotal'),placeCount:number('guidePlaceTotal'),goalCount:number('guideGoalTotal'),
  places:rows('#guidePlaces'),goals:rows('#guideObjectiveLists'),photo,
  fits:document.documentElement.scrollWidth<=innerWidth+1,
  objectivesHidden:byId('guideObjectives').hidden,
  stops:[...byId('guideChecklist').querySelectorAll('input')].map(input=>input.value)
 };
}

try {
 const port = await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('Chrome no abrió el puerto de pruebas')),10000);
  processChrome.once('error',reject);
  processChrome.stderr.on('data',bytes=>{
   const match=String(bytes).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
   if(match){clearTimeout(timer);resolve(match[1]);}
  });
 });
 const [page] = await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json());
 socket = new WebSocket(page.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 let serial=0;
 const pending=new Map(), browserErrors=[];
 socket.onmessage=event=>{
  const msg=JSON.parse(event.data), req=pending.get(msg.id);
  if(req){pending.delete(msg.id);msg.error?req.reject(msg.error):req.resolve(msg.result);}
  if(msg.method==='Runtime.exceptionThrown') browserErrors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
 };
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++serial;
  pending.set(id,{resolve,reject});
  socket.send(JSON.stringify({id,method,params}));
 });
 async function evaluate(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
  return r.result.value;
 }
 async function waitFor(expression){
  for(let i=0;i<120;i++){
   try{if(await evaluate(expression)) return;}
   catch(error){if(!/context/i.test(String(error))) throw error;}
   await delay(50);
  }
  throw new Error('La guía no se cargó: '+expression);
 }
 const ready=zone=>{
  const hash=JSON.stringify('#guia='+zone);
  return 'location.hash==='+hash+' && document.querySelector("#guideDirectoryList [aria-current=page]")?.getAttribute("href")==='+hash;
 };
 const navigate=(zone,width,batch)=>{
  const url = new URL(start);
  url.searchParams.set('audit',width+'-'+batch);
  url.hash='guia='+zone;
  return send('Page.navigate',{url:url.href});
 };
 const sorted=xs=>[...xs].sort();
 const errors=[];
 function checkGroup(zone,type,groups,expected){
  const seen=new Set(), categories=new Set();
  for(const g of groups){
   const context=zone+' · '+type+' · '+g.category;
   assert(!g.open,'Categoría abierta al entrar: '+context);
   assert(!categories.has(g.category),'Categoría repetida: '+context);
   categories.add(g.category);
   assert.equal(g.count,g.entries.length,context);
   const count = g.maps.length>1 ? g.maps.reduce((acc,m)=>acc+m.count,0) : g.entries.length;
   assert.equal(count,g.entries.length,'Reparto de mapa incompleto: '+context);
   assert(g.maps.length,'Falta enlace al mapa: '+context);
   for(const [index,map] of g.maps.entries()){
    const q=new URLSearchParams(map.href.slice(1));
    assert.equal(q.get('zona'),zone,context);
    assert.equal(q.get('objetivos'),g.category,context);
    if(g.maps.length>1) assert.equal(q.get('parte'),String(index+1),context);
   }
   for(const entry of g.entries){
    assert(!seen.has(entry.id),'Punto duplicado: '+context+' / '+entry.id);
    assert.equal(expected[entry.id],g.category,'ID ausente o categoría incorrecta: '+context+' / '+entry.id);
    const q=new URLSearchParams(entry.href.slice(1));
    assert.equal(q.get('lugar'),entry.id,context);
    assert.equal(q.get('zona'),zone,context);
    seen.add(entry.id);
   }
  }
  assert.deepEqual(sorted(seen),sorted(Object.keys(expected)),'Puntos omitidos: '+zone+' · '+type);
 }
 await send('Runtime.enable');
 for(const [width,height] of [[1280,900],[390,844],[320,740]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<720});
  await navigate('key-lento',width,0);
  await waitFor(ready('key-lento'));
  const expected=await evaluate('('+catalog.toString()+')()');
  const actual=await evaluate('[...document.querySelectorAll("#guideDirectoryList a")].map(a=>a.hash.slice(6))');
  assert.deepEqual(sorted(actual),sorted(Object.keys(expected)),'El selector no cubre todo el catálogo con coordenadas');
  let covers=0, portraits=0;
  let sections=0;
  for(const [index,zone] of actual.entries()){
   if(index%24===0){await navigate(zone,width,index); }
   else await evaluate('location.hash='+JSON.stringify('#guia='+zone));
   await waitFor(ready(zone));
   const snapshot=await evaluate('('+guideSnapshot.toString()+')()');
   const {places,goals}=expected[zone];
   try {
    assert(snapshot.fits,'Desbordamiento de la página');
    assert.equal(snapshot.placeCount,Object.keys(places).length,'Subtotal de lugares');
    assert.equal(snapshot.goalCount,Object.keys(goals).length,'Subtotal de objetivos');
    assert.equal(snapshot.total,snapshot.placeCount+snapshot.goalCount,'Total de la guía');
    assert.equal(snapshot.objectivesHidden,!snapshot.goalCount,'Visibilidad de la sección de objetivos');
    assert(snapshot.stops.every(id=>Object.hasOwn(places,id)),'Parada fuera de la zona');
    assert.equal(snapshot.stops.length,new Set(snapshot.stops).size,'Paradas repetidas');
    checkGroup(zone,'lugares',snapshot.places,places);
    checkGroup(zone,'objetivos',snapshot.goals,goals);
    sections+=snapshot.places.length+snapshot.goals.length;
    if(snapshot.photo){
     covers++;
     const {photo}=snapshot;
     assert(photo.loaded && photo.alt && photo.within,'Portada que no carga o queda fuera: '+photo.src);
     assert(Math.abs(photo.width/photo.height-16/9)<0.02,'La portada pierde el formato horizontal');
     if(photo.isPortrait){portraits++;assert.equal(photo.fit,'contain','Portada vertical recortada');}
    }
    if(zone==='downtown'){
     assert.equal(snapshot.photo?.src,'assets/poi-photos/L190.jpg','Portada de Downtown');
     assert(snapshot.placeCount>snapshot.goalCount && snapshot.goalCount>0,'Guía de Downtown incompleta');
    }
   } catch(error) {
    errors.push(width+'px / '+zone+': '+error.message);
   }
  }
  console.log(width+'px: '+actual.length+' guías, '+sections+' categorías, '+covers+' portadas ('+portraits+' de origen vertical, sin recorte)');
 }
 for(const error of errors) console.error(error);
 assert.deepEqual(errors,[]);
 assert.deepEqual(browserErrors,[]);
} finally {
 socket?.close();
 processChrome.kill();
 await Promise.race([finished,delay(2000)]);
 await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});
}
