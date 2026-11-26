import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createServer} from "node:net";
import {mkdir,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
assert.equal(Number(process.versions.node.split(".")[0]),24,"IP-30 requires the project Node 24 runtime");
const listener=createServer();await new Promise(done=>listener.listen(0,"127.0.0.1",done));const port=listener.address().port;await new Promise(done=>listener.close(done));
const origin="http://127.0.0.1:"+port;
const child=spawn(process.execPath,[resolve("node_modules/next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(port)],{cwd:resolve("apps/web"),windowsHide:true,stdio:["ignore","pipe","pipe"]});
let log="";for(const stream of [child.stdout,child.stderr])stream.on("data",data=>{log=(log+data.toString()).slice(-4000);});
const results=[];
async function check(name,fn){await fn();results.push({name,passed:true});}
try{
 let ready=false;for(let i=0;i<90;i++){try{const r=await fetch(origin+"/api/health",{signal:AbortSignal.timeout(1500)});if(r.ok){ready=true;break;}}catch{}await new Promise(done=>setTimeout(done,500));}assert.ok(ready,"Production server not ready: "+log);
 await check("CSP nonce matches all scripts, changes per request and overrides untrusted headers",async()=>{let previous;for(let i=0;i<2;i++){const r=await fetch(origin,{headers:{"x-nonce":"attacker","Content-Security-Policy":"script-src *"}});assert.equal(r.status,200);const policy=r.headers.get("content-security-policy");const nonce=policy?.match(/'nonce-([^']+)'/)?.[1];assert.ok(nonce&&nonce.length>=24&&nonce!=="attacker"&&nonce!==previous);assert.match(policy,/'strict-dynamic'/);assert.doesNotMatch(policy,/unsafe-eval/);assert.match(r.headers.get("cache-control"),/no-store/);const html=await r.text(),scripts=html.match(/<script\b[^>]*>/g)??[];assert.ok(scripts.length>0);for(const script of scripts)assert.ok(script.includes('nonce="'+nonce+'"'),script);previous=nonce;}});
 await check("Admin login and unknown pages receive CSP and standard security headers",async()=>{for(const path of ["/yonetim/giris","/ip30-bulunamayan-sayfa"]){const r=await fetch(origin+path);assert.equal(r.status,path.includes("bulunamayan")?404:200);assert.match(r.headers.get("content-security-policy"),/nonce-/);assert.equal(r.headers.get("x-content-type-options"),"nosniff");assert.equal(r.headers.get("referrer-policy"),"no-referrer");assert.equal(r.headers.get("x-frame-options"),"SAMEORIGIN");assert.equal(r.headers.get("x-powered-by"),null);}});
 await check("Private API responses cannot be cached",async()=>{for(const path of ["/api/storefront/customer","/api/storefront/purchase/result","/api/storefront/invoice/00000000-0000-4000-8000-000000000000"]){const r=await fetch(origin+path);assert.ok([401,403].includes(r.status));assert.match(r.headers.get("cache-control"),/no-store/);assert.equal(r.headers.get("x-content-type-options"),"nosniff");}});
 await check("Unauthenticated malformed media is rejected before multipart decoding",async()=>{const r=await fetch(origin+"/api/media",{method:"POST",body:"malformed"});assert.equal(r.status,401);assert.doesNotMatch(await r.text(),/select |insert |sharp|postgres|password/i);});
 await check("Storefront mutation rejects foreign Origin",async()=>{const r=await fetch(origin+"/api/storefront/cart",{method:"POST",headers:{origin:"https://foreign.invalid","content-type":"application/json"},body:'{"action":"sync"}'});assert.equal(r.status,403);assert.equal((await r.json()).error,"ORIGIN_FORBIDDEN");});
 await check("Preview pages and generated assets still resolve under security middleware",async()=>{for(const path of ["/magaza-tasarim","/storefront-demo/cardigan-360.webp","/robots.txt","/sitemap.xml"]){const r=await fetch(origin+path);assert.equal(r.status,200,path);}});
 await mkdir(resolve("test/ip30"),{recursive:true});await writeFile(resolve("test/ip30/http.json"),JSON.stringify({at:new Date().toISOString(),productionBuild:true,node:process.version,results},null,2));console.log(JSON.stringify({checks:results.length,passed:true}));
}finally{child.kill();await Promise.race([new Promise(done=>child.once("exit",done)),new Promise(done=>setTimeout(done,3000))]);}
