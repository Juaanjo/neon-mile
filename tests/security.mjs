import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const html = await read('index.html');
const policyTag = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
assert(policyTag);
assert(policyTag.index < html.indexOf('<script'));
const directives = new Map(policyTag[1].split('; ').map(directive => {
 const [key,...values] = directive.split(' ');
 return [key, values];
}));
const scriptSources = directives.get('script-src');
assert(!scriptSources.includes("'unsafe-inline'"));
assert.deepEqual(directives.get('script-src-attr'), ["'none'"]);
assert.deepEqual(directives.get('object-src'), ["'none'"]);
assert.deepEqual(directives.get('base-uri'), ["'none'"]);
assert(directives.get('frame-src').includes('https://tally.so'));
assert.match(html, /<meta name="referrer" content="no-referrer">/);
for (const [,script] of html.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/g)) {
 const digest = createHash('sha256').update(script).digest('base64');
 assert(scriptSources.includes("'sha256-" + digest + "'"));
}

const section = (start, end) => html.slice(html.indexOf(start), html.indexOf(end, html.indexOf(start)));
const local = {L1:[960,600]};
const photoPath = runInNewContext(section('const communityMedia', '// Describe only') + '\nphotoPath', {photoIndex:local});
assert.equal(photoPath({id:'L1',screenshot:'screenshots/other.webp'}), 'assets/poi-photos/L1.jpg');
assert.equal(photoPath({id:'L2',screenshot:'https://example.test/photo.webp'}), null);
assert.equal(photoPath({id:'L2'}), null);
const window = {};
runInNewContext(await read('assets/community-objectives.js'),{window});
for (const place of window.LEONIDA_COMMUNITY_OBJECTIVES.filter(place => place.screenshot)) {
 assert(photoPath(place)?.endsWith('/' + place.screenshot), place.id);
}

const elements = {progressFile:{},storageStatus:{}};
const initial = 'L1';
let accepted = false, confirmations = 0, writes = 0;
const context = {
 $:id => elements[id] ??= {},
 byId:new Map([['L1',{}],['L2',{}]]),
 done:new Set([initial]),
 savedPlaces:new Set(),
 maxProgressPlaces:20000,
 confirm(){confirmations++; return accepted;},
 save(){writes++; return true;},
 saveRoundOrder(){return true;},
 render(){}
};
runInNewContext(section('const maxProgressFileBytes', 'let incomingProgress') +
 section("$('importProgress').onclick", "$('resetProgress').onclick"), context);
const input = {value:'backup.json',files:[]};
async function load(file) {
 input.files = [file];
 await elements.progressFile.onchange({target:input});
 assert.equal(input.value,'');
}
const backup = (completed, round) => ({
 size:128,
 text:async () => JSON.stringify({app:'leonida-atlas',dataset:'gtadb-landmarks',completed,round})
});
await load({size:2 * 1024 * 1024 + 1,text:async () => assert.fail('Archivo demasiado grande')});
await load(backup(['desconocido']));
assert.equal(writes,0);
assert.deepEqual([...context.done],[initial]);
await load(backup(['L2']));
assert.equal(confirmations,1);
assert.equal(writes,0);
assert.deepEqual([...context.done],[initial]);
accepted = true;
await load(backup(['L2']));
assert.equal(confirmations,2);
assert.equal(writes,1);
assert.deepEqual([...context.done],['L2']);
await load(backup(['L1','L2'],['L1']));
assert.equal(writes,2);
assert.equal(confirmations,2);
assert.deepEqual([...context.done],['L1','L2']);
console.log('Seguridad: CSP, hashes de scripts, rutas de fotos e importación de progreso verificados.');
