import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const root = new URL('../',import.meta.url);
const read = (file,encoding) => readFile(new URL(file,root),encoding);
const base = new URL('https://example.test/neon-mile/');
const manifest = JSON.parse(await read('neon-mile.webmanifest','utf8'));
const start = new URL(manifest.start_url,base);
assert.equal(new URL(manifest.id,base).href,base.href);
assert.equal(new URL(manifest.scope,base).href,base.href);
assert.equal(start.hash,'#mapa&vuelta=lista');
assert.equal(manifest.display,'standalone');

const html = await read('index.html','utf8');
assert.match(html,/<link rel="manifest" href="neon-mile.webmanifest">/);
assert.match(html,/<link rel="apple-touch-icon" href="assets\/app-icon-vi-180.png">/);
for (const icon of [...manifest.icons,{src:'assets/app-icon-vi-180.png',sizes:'180x180'}]) {
 const data = await read(icon.src);
 assert.equal(data.subarray(1,4).toString(),'PNG');
 assert.equal(data.readUInt32BE(16) + 'x' + data.readUInt32BE(20),icon.sizes);
}

const handlers = new Map(), stores = new Map();
let online = true, status = 200, claimed = false;
function store(key) {
 if (stores.has(key)) return stores.get(key);
 const entries = new Map();
 const created = {
  async addAll(requests) {
   for (const {url} of requests) {
    const file = new URL(url).pathname.slice(base.pathname.length);
    entries.set(url,new Response(await read(file)));
   }
  },
  async match(request) {
   return entries.get(request.url || request)?.clone();
  }
 };
 stores.set(key,created);
 return created;
}

runInNewContext(await read('sw.js','utf8'),{
 self:{
  registration:{scope:base.href},
  addEventListener:(name,handler) => handlers.set(name,handler),
  clients:{claim:async () => {claimed = true;}}
 },
 caches:{open:async key => store(key),keys:async () => [...stores.keys()],delete:async key => stores.delete(key)},
 fetch:async () => {
  if (!online) throw Error('Sin conexión');
  return new Response('network',{status});
 },
 setTimeout,clearTimeout,AbortController,URL,Request,Response
});

const signal = name => {
 let done;
 handlers.get(name)({waitUntil:value => {done = value;}});
 return done;
};
const serve = (path,mode = 'cors',method = 'GET') => {
 let result;
 handlers.get('fetch')({
  request:{url:new URL(path,base).href,mode,method},
  respondWith:value => {result = value;}
 });
 return result;
};

store('neon-mile-app:/neon-mile/:previous');
store('neon-mile-app:/another-project/:keep');
await signal('install');
await signal('activate');
assert(claimed);
assert(!stores.has('neon-mile-app:/neon-mile/:previous'));
assert(stores.has('neon-mile-app:/another-project/:keep'));
assert.equal(await (await serve('./','navigate')).text(),'network');
status = 503;
assert.match(await (await serve('./','navigate')).text(),/roundNextPending/);
online = false;
for (const route of ['./','./?source=app','index.html']) {
 assert.match(await (await serve(route,'navigate')).text(),/roundListTools/);
}
for (const [,url] of html.matchAll(/<script src="([^"]+)"/g)) {
 assert((await serve(url)).ok,'Offline: ' + url);
}
assert((await serve('assets/day/0/1_1.jpg')).ok);
for (const {src} of manifest.icons) assert((await serve(src)).ok);
assert((await serve('assets/neon-mile-mark.png')).ok);
assert((await serve('assets/neon-mile-wordmark.png')).ok);
assert((await serve('assets/tiles/0/1_1.jpg')).ok);
assert((await serve('assets/tiles/0/1_2.jpg')).ok);
assert.equal(serve('assets/tiles/0/1_3.jpg'),undefined);
assert.equal(serve('assets/tiles/4/0_0.jpg'),undefined);
assert.equal(serve('https://external.test/api'),undefined);
assert.equal(serve('./','navigate','POST'),undefined);
console.log('PWA: manifest, iconos, instalación de caché, arranque sin red, mapas base y ámbito verificados.');
