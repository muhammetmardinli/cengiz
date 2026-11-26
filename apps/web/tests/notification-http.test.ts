import assert from "node:assert/strict";
import {test} from "node:test";
import {randomUUID} from "node:crypto";
import {createNotificationHttp} from "../src/lib/notification-http";
import type {AdminContext} from "../src/lib/admin-model";
test("IP-36 notification HTTP enforces auth, Origin, bounded JSON and rate limits",async()=>{
 const origin="http://127.0.0.1:3000",actor:AdminContext={storeId:randomUUID(),storeName:"Test",name:"Test",email:"test@example.invalid",role:"owner",permissions:["operations.read"],logoId:null,modules:[],settingsVersion:1};let authorized=true,limited=false;const writes:unknown[]=[],quotas:number[]=[];
 const h=createNotificationHttp({context:async()=>{if(!authorized)throw Object.assign(Error("private"),{status:401});return actor;},origin:()=>origin,limit:async(_key,count)=>{quotas.push(count);if(limited)throw Object.assign(Error("private"),{status:429,code:"RATE_LIMITED"});},feed:async()=>({items:[],total:0,unreadCount:0,page:1,pageSize:30,lowStockThreshold:5,canSetThreshold:false}),change:async(_actor,input)=>{writes.push(input);}});
 const post=(body:string,source=origin,type="application/json")=>h.POST(new Request(origin+"/api/admin-notifications",{method:"POST",headers:{origin:source,"content-type":type},body}));
 authorized=false;assert.equal((await h.GET(new Request(origin+"/api/admin-notifications"))).status,401);authorized=true;const get=await h.GET(new Request(origin+"/api/admin-notifications"));assert.equal(get.status,200);assert.equal(get.headers.get("cache-control"),"private, no-store");
 assert.equal((await post('{}',"https://foreign.invalid")).status,403);assert.equal((await post('{}',origin,"text/plain")).status,400);assert.equal((await post('{')).status,400);assert.equal((await post(' '.repeat(12001))).status,413);assert.equal((await post(JSON.stringify({action:"read",items:[],read:true}))).status,400);assert.equal((await post(JSON.stringify({action:"threshold",value:-1}))).status,400);assert.equal(writes.length,0);
 assert.equal((await post(JSON.stringify({action:"read",items:[{id:randomUUID(),revision:1}],read:true}))).status,200);assert.equal(writes.length,1);assert.equal((await post(JSON.stringify({action:"threshold",value:5}))).status,200);assert.equal(quotas.at(-1),10);limited=true;assert.equal((await post(JSON.stringify({action:"threshold",value:5}))).status,429);assert.equal(writes.length,2);
});
