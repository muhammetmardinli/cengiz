import {spawn} from "node:child_process";
import {mkdir,writeFile,readFile,createWriteStream} from "node:fs";
import {promisify} from "node:util";
import {resolve} from "node:path";
const dir=resolve("local-data/ip30/checks");await promisify(mkdir)(dir,{recursive:true});
const jobs=[
 ["environment",["run","env:check"]], ["lint",["run","lint"]], ["types",["run","typecheck"]],
 ["unit-and-http",["run","test"]],
 ["production-security-http",["scripts/quality/ip30-http.mjs"]],
 ["postgres",["exec","--","tsx","--test","--test-concurrency=1","packages/db/tests/foundation.test.ts","packages/auth/tests/staff.test.ts","packages/settings/tests/settings.test.ts","apps/web/tests/admin-access.test.ts","apps/web/tests/support-admin.test.ts","apps/web/tests/admin-notifications-db.test.ts","packages/catalog/tests/catalog.test.ts","packages/catalog/tests/grouping.test.ts","packages/catalog/tests/inventory.test.ts","packages/catalog/tests/transfer.test.ts","packages/catalog/tests/storefront.test.ts","packages/catalog/tests/ip37-publishing.test.ts","packages/catalog/tests/ip38-search.test.ts","packages/catalog/tests/bulk.test.ts","packages/content/tests/ip38-seo.db.test.ts","packages/customers/tests/customer.test.ts","packages/promotions/tests/service.test.ts","packages/checkout/tests/checkout-db.test.ts","packages/checkout/tests/storefront-db.test.ts","packages/checkout/tests/pool-db.test.ts"]],
 ["worker",["run","worker:test"]],["financial-concurrency",["run","spike:ip03"]],
];
const artifacts=resolve("test/ip30");await promisify(mkdir)(artifacts,{recursive:true});
const results=[];
for(const [name,args] of jobs){const start=Date.now();const stream=createWriteStream(resolve(dir,name+".log"));const code=await new Promise((done,reject)=>{const p=spawn(name==="production-security-http"?process.execPath:"npm.cmd",args,{shell:name!=="production-security-http",windowsHide:true,stdio:["ignore","pipe","pipe"]});p.stdout.pipe(stream,{end:false});p.stderr.pipe(stream,{end:false});p.on("error",reject);p.on("close",done);});await new Promise(done=>stream.end(done));const logText=await promisify(readFile)(resolve(dir,name+".log"),"utf8");const testCounts=[...logText.matchAll(/(?:ℹ tests |# tests )(\d+)/g)].map(m=>Number(m[1]));results.push({name,code,testCount:testCounts.reduce((a,b)=>a+b,0),durationMs:Date.now()-start,log:"local-data/ip30/checks/"+name+".log"});await promisify(writeFile)(resolve(dir,"results.json"),JSON.stringify({at:new Date().toISOString(),results},null,2));await promisify(writeFile)(resolve(artifacts,"checks.json"),JSON.stringify({at:new Date().toISOString(),results},null,2));console.log(JSON.stringify(results.at(-1)));}
process.exitCode=results.some(r=>r.code!==0)?1:0;
