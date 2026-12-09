import {defineConfig} from 'vite';
import {readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
function walk(dir,prefix=''){return readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(join(dir,x.name),prefix+x.name+'/'):[prefix+x.name])}
export default defineConfig({base:'./',esbuild:{jsx:'automatic'},plugins:[{name:'offline-production',apply:'build',closeBundle(){
 const files=walk('dist').filter(x=>x!=='sw.js').map(x=>'./'+x),cache='laxmi-v04-'+Date.now();
 writeFileSync('dist/sw.js',`const CACHE=${JSON.stringify(cache)},FILES=${JSON.stringify(files)};
 const ROOT=self.registration.scope,INDEX=new URL('./index.html',ROOT).href;
 const STATIC=new Set(FILES.map(f=>new URL(f,ROOT).href));
 self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new URL(f,ROOT).href))).then(()=>self.skipWaiting())));
 self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('laxmi-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
 self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(ROOT))return;
 if(r.mode==='navigate'&&(u.pathname===new URL(ROOT).pathname||u.pathname===new URL(INDEX).pathname)){e.respondWith(fetch(r).catch(()=>caches.open(CACHE).then(c=>c.match(INDEX))));return}
 if(STATIC.has(u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(r)).then(v=>v||fetch(r)));
 });`);
}}]});
