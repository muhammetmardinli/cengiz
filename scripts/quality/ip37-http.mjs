import assert from "node:assert/strict";
import {mkdir,readFile,writeFile} from "node:fs/promises";
const origin=process.env.STOREFRONT_TEST_ORIGIN??"http://127.0.0.1:3000";
const checks=[];
async function get(path,status){const r=await fetch(origin+path,{redirect:"manual",signal:AbortSignal.timeout(15000)});assert.equal(r.status,status,path);return r;}
const health=await get("/api/health",200);assert.deepEqual(await health.json(),{status:"ok",service:"web"});checks.push("health");
for(const path of ["/api/media/library","/api/media/library?thumbnail=00000000-0000-4000-8000-000000000001","/api/content","/api/grouping/categories"]){const r=await get(path,401);assert.match(r.headers.get("cache-control"),/no-store/);assert.ok(!(await r.text()).includes("SELECT"));checks.push("anonymous GET "+path);}
const post=await fetch(origin+"/api/media/library",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action:"remove",id:"00000000-0000-4000-8000-000000000001"}),signal:AbortSignal.timeout(15000)});assert.equal(post.status,401);checks.push("anonymous library mutation");
for(const path of ["/yonetim/medya","/yonetim/kategoriler","/yonetim/koleksiyonlar","/yonetim/icerik"]){const r=await fetch(origin+path,{redirect:"manual",signal:AbortSignal.timeout(15000)});assert.ok([302,303,307].includes(r.status),path);checks.push("protected "+path);}
for(const path of ["/","/kadin","/erkek","/kadin/tum-urunler","/odeme","/hesabim/adresler"]){const r=await get(path,200);assert.match(r.headers.get("content-security-policy"),/nonce-/);assert.ok((await r.text()).includes('lang="tr"'));checks.push("storefront "+path);}
const result={at:new Date().toISOString(),buildId:(await readFile("apps/web/.next/BUILD_ID","utf8")).trim(),passed:true,checks,scope:"Actual production HTTP and anonymous access; authenticated media, publication and legal scenarios run against isolated PostgreSQL fixtures. No real-store fixtures or provider calls."};await mkdir("test/ip37",{recursive:true});await writeFile("test/ip37/http.json",JSON.stringify(result,null,2)+"\n");console.log(JSON.stringify(result));
