// Academy 0.16.UX1-R5 — verified shell, no auth/error response caching.
const VERSION = "6.6.1-premium-visual-16ux1-evolution-18-09-icon2-r1";
const PREFIX = "ai-creator-academy-";
const CACHE = PREFIX + VERSION;
const HASHES = {
  "apple-touch-icon.png": "87ed5a0d2788f697dd2b5a7a28bdbd9f3747fde5e9a417adf78af1ad05922edf",
  "courses.json": "7dafbb6897cadab7a403a51a979e1b2446d7a5a139b2fcf0901ea70ad1bbf477",
  "curriculum-business.json": "bbab20613cbec9374c2b453086199bc430960a27fac123bcef388560b6365459",
  "curriculum-creator.json": "b4268f4590bfdfd21adf2bdc3d4aa4f40d57befabb6f4faa6528902324eee809",
  "icon-192.png": "12d3dbfdf0d854d3c6c3b0533a3d22330383ede670174b39452ef44b1ba97b19",
  "icon-512.png": "8c2feed86daed1d960e35ba131761faaacc27b70ac185aee06b76697f28f578f",
  "index.html": "d3fe3e211a92b00cdfcd560341a74450927aa602f194b8b24e96a6f389773bb9",
  "manifest.webmanifest": "0b83195c29746c6a733a6d7a22a7d23bcf8f623ea7ad9bc0f878815e43382a30"
};
const BASE = new URL("./", self.location.href);
function assetName(url) {
 const u = new URL(url);
 if (u.origin !== BASE.origin || !u.pathname.startsWith(BASE.pathname)) return null;
 const name = u.pathname.slice(BASE.pathname.length) || "index.html";
 if (u.search && !(u.search === "?v=2" && ["apple-touch-icon.png", "icon-192.png", "icon-512.png", "manifest.webmanifest"].includes(name))) return null;
 return Object.hasOwn(HASHES,name) ? name : null;
}
function assetURL(name){return new URL(name, BASE).href;}
function revisionURL(name){return assetURL(name)+(["apple-touch-icon.png", "icon-192.png", "icon-512.png", "manifest.webmanifest"].includes(name)?"?v=2":"");}
async function validResponse(res, name) {
 if (!res || !res.ok || res.redirected || !["basic","default"].includes(res.type)) return false;
 if (/no-store|private/i.test(res.headers.get("cache-control") || "")) return false;
 const buf = await res.clone().arrayBuffer();
 const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buf)), b=>b.toString(16).padStart(2,"0")).join("");
 return digest === HASHES[name];
}
self.addEventListener("install", e => { e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try { for(const name of Object.keys(HASHES)){
  const res=await fetch(revisionURL(name),{cache:"reload",credentials:"same-origin"});
  if (!await validResponse(res,name)) throw Error("Shell non verificabile: "+name);
  await cache.put(assetURL(name),res);
 }} catch(err) { await caches.delete(CACHE); throw err; }
 // Let existing clients close before replacing their shell. No forced reload.
 })()); });
self.addEventListener("activate", e=>{e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})());});
self.addEventListener("fetch", e=>{
 const req=e.request; if(req.method!=="GET")return;
 const name=assetName(req.url); if(!name)return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  let res;
  try { res=await fetch(req); } catch(err) {
   const saved=await cache.match(assetURL(name));
   return saved||new Response("Risorsa non disponibile offline",{status:503});
  }
  // Explicit denial/redirect or unrecognized content goes to the client unchanged.
  // Never substitute a cached response for an authentication error.
  if(await validResponse(res,name))await cache.put(assetURL(name),res.clone()).catch(()=>{});
  return res;
 })());
});
