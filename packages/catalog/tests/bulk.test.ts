import assert from "node:assert/strict";
import {test} from "node:test";
import {randomUUID} from "node:crypto";
import {and,eq,sql} from "drizzle-orm";
import {AccessError} from "@cengiz/auth";
import * as db from "@cengiz/db";
import {createCatalogService} from "../src/service";
import type {BulkPreview} from "../src/contracts";
const origin="http://127.0.0.1:3000";
test("Bulk catalogue selection and atomic mutations on isolated PostgreSQL",{timeout:120000},async t=>{
 const base=db.createDatabaseClient("test"),rollback=Error("fixture rollback");
 try{await base.db.transaction(async tx=>{
 const client={...base,db:tx} as unknown as typeof base;
 const [store,other]=await tx.insert(db.stores).values([{code:"bulk-ui-"+randomUUID(),name:"Bulk A"},{code:"bulk-ui-"+randomUUID(),name:"Bulk B"}]).returning();const storeId=store.id;
 const [tax]=await tx.insert(db.taxClasses).values({storeId,name:"KDV",basisPoints:2000}).returning();
 const ids=Array.from({length:75},()=>randomUUID()),vids=ids.map(()=>randomUUID());
 await tx.insert(db.products).values(ids.map((id,i)=>({id,storeId,taxClassId:tax.id,title:"Ürün "+i,slug:"urun-"+i,brand:i%2?"Marka A":"Marka B",tags:["Sezon"],description:i===74?"":"Açıklama"})));
 await tx.insert(db.productVariants).values(ids.map((id,i)=>({id:vids[i],storeId,productId:id,sku:"BULK-"+i,values:[],combinationKey:"default"})));
 await tx.insert(db.variantPrices).values(vids.map((id,i)=>({storeId,variantId:id,amountMinor:BigInt(10000+i*100),costMinor:777n})));
 await tx.insert(db.inventoryBalances).values(vids.map((id,i)=>({storeId,variantId:id,physical:i%2?5:0})));
 const [foreignTax]=await tx.insert(db.taxClasses).values({storeId:other.id,name:"KDV",basisPoints:2000}).returning();const [foreign]=await tx.insert(db.products).values({id:randomUUID(),storeId:other.id,taxClassId:foreignTax.id,title:"Özel diğer mağaza",slug:"ozel"}).returning();
 const [category,second]=await tx.insert(db.categories).values([{id:randomUUID(),storeId,name:"Kategori",slug:"kategori"},{id:randomUUID(),storeId,name:"İkinci",slug:"ikinci"}]).returning();
 const [collection,rule]=await tx.insert(db.collections).values([{id:randomUUID(),storeId,name:"Elle",slug:"elle",type:"manual"},{id:randomUUID(),storeId,name:"Otomatik",slug:"otomatik",type:"rule",rules:{join:"all",conditions:[{field:"brand",op:"equals",value:"Marka A"}]}}]).returning();
 let allowed=true,actorId="fixture-owner";
 const staff={requireStaff:async()=>{if(!allowed)throw new AccessError("PERMISSION_DENIED",403);return {userId:actorId,permissions:new Set(["products.read","products.write"])};},limitOperation:async()=>{}} as never;
 const service=createCatalogService({client,staff,storeId,baseURL:origin,media:{hasReadyCover:async()=>true}});
 const headers=new Headers({origin,"content-type":"application/json"});
 async function call(body:object){const r=await service.handle(new Request(origin+"/api/catalog",{method:"POST",headers,body:JSON.stringify(body)}));return {status:r.status,data:await r.json()};}
 const preview=async(selection:object,operation:object)=>{const r=await call({action:"bulk.preview",selection,operation});assert.equal(r.status,200,JSON.stringify(r.data));return r.data as BulkPreview;};
 const commit=(p:BulkPreview)=>call({action:"bulk.commit",id:p.id,token:p.token});
 const row=async(id:string)=>{const [r]=await tx.select().from(db.products).where(and(eq(db.products.storeId,storeId),eq(db.products.id,id)));return r;};
 const selected=async(...id:string[])=>({kind:"ids",items:await Promise.all(id.map(async id=>({id,version:(await row(id)).version})))});
 await t.test("conditional filtered selection spans pages; price/stock remain unchanged and other store is private",async()=>{
  const list=await service.list(headers,{stock:"out",brand:"Marka B",tag:"Sezon",min:"10000",max:"20000",page:2,size:"25"});assert.equal(list.total,38);assert.equal(list.items.length,13);
  const p=await preview({kind:"filtered",query:list.query},{kind:"tag",mode:"add",value:"Toplu"});assert.equal(p.total,38);assert.equal(p.affected,38);assert.ok(!JSON.stringify(p).includes(foreign.title));assert.equal((await commit(p)).data.affected,38);
  for(let i=0;i<75;i++)assert.equal((await row(ids[i])).tags.includes("Toplu"),i%2===0);
  const [price]=await tx.select().from(db.variantPrices).where(eq(db.variantPrices.variantId,vids[0]));assert.equal(price.amountMinor,10000n);assert.equal(price.costMinor,777n);
  const [stock]=await tx.select().from(db.inventoryBalances).where(eq(db.inventoryBalances.variantId,vids[1]));assert.equal(stock.physical,5);
  assert.equal((await call({action:"bulk.preview",selection:{kind:"ids",items:[{id:foreign.id,version:1}]},operation:{kind:"status",value:"draft"}})).status,409);
 });
 await t.test("publication reports missing requirements and cannot partially apply",async()=>{
  const p=await preview(await selected(ids[1],ids[74]),{kind:"status",value:"published"});assert.equal(p.blocked,1);assert.match(p.issues[0].message,/Açıklama/);assert.equal((await commit(p)).status,409);assert.equal((await row(ids[1])).status,"draft");
  const valid=await preview(await selected(ids[1]),{kind:"status",value:"published"});assert.equal((await commit(valid)).status,200);assert.equal((await row(ids[1])).status,"published");assert.ok((await row(ids[1])).firstPublishedAt);
 });
 await t.test("category and manual collection membership preserve existing links/order; rule collection is protected",async()=>{
  await tx.insert(db.productCategories).values({storeId,productId:ids[2],categoryId:second.id,primary:true});
  const p=await preview(await selected(ids[2],ids[3]),{kind:"category",id:category.id,mode:"add"});assert.equal((await commit(p)).data.affected,2);let links=await tx.select().from(db.productCategories).where(eq(db.productCategories.productId,ids[2]));assert.equal(links.length,2);assert.equal(links.find(l=>l.categoryId===second.id)?.primary,true);
  const remove=await preview(await selected(ids[2]),{kind:"category",id:category.id,mode:"remove"});await commit(remove);links=await tx.select().from(db.productCategories).where(eq(db.productCategories.productId,ids[2]));assert.equal(links.length,1);
  await tx.insert(db.collectionItems).values({storeId,collectionId:collection.id,productId:ids[0],position:0});
  const c=await preview(await selected(ids[2],ids[3]),{kind:"collection",id:collection.id,mode:"add"});await commit(c);const members=await tx.select().from(db.collectionItems).where(eq(db.collectionItems.collectionId,collection.id)).orderBy(db.collectionItems.position);assert.equal(members.length,3);assert.equal(members[0].productId,ids[0]);assert.deepEqual(members.map(m=>m.position),[0,1,2]);
  assert.equal((await call({action:"bulk.preview",selection:await selected(ids[0]),operation:{kind:"collection",id:rule.id,mode:"add"}})).status,409);
 });
 await t.test("all products supports exclusions and replay is durable, audited exactly once",async()=>{
  const p=await preview({kind:"all",excludeIds:[ids[74]]},{kind:"status",value:"archived"});assert.equal(p.total,74);const first=await commit(p);assert.equal(first.data.affected,74);assert.equal((await commit(p)).data.replayed,true);
  const restarted=createCatalogService({client,staff,storeId,baseURL:origin});const replay=await restarted.handle(new Request(origin+"/api/catalog",{method:"POST",headers,body:JSON.stringify({action:"bulk.commit",id:p.id,token:p.token})}));assert.equal((await replay.json()).replayed,true);
  const audits=await tx.select().from(db.auditEvents).where(and(eq(db.auditEvents.correlationId,p.id),eq(db.auditEvents.action,"catalog.bulk_completed")));assert.equal(audits.length,1);assert.equal((await row(ids[74])).status,"draft");
  const [b]=await tx.select().from(db.products).where(eq(db.products.id,foreign.id));assert.equal(b.status,"draft");
 });
 await t.test("forgery, revocation and changed records or filter membership invalidate review",async()=>{
  const p=await preview(await selected(ids[5]),{kind:"tag",mode:"add",value:"Kontrol"});assert.equal((await call({action:"bulk.commit",id:p.id,token:"0".repeat(64)})).status,409);actorId="other-actor";assert.equal((await commit(p)).status,409);actorId="fixture-owner";allowed=false;assert.equal((await commit(p)).status,403);allowed=true;
  await tx.update(db.products).set({version:sql`${db.products.version}+1`}).where(eq(db.products.id,ids[5]));assert.equal((await commit(p)).status,409);assert.ok(!(await row(ids[5])).tags.includes("Kontrol"));
  const filtered=await preview({kind:"filtered",query:{status:"draft"}},{kind:"tag",mode:"add",value:"Yeni"});await tx.insert(db.products).values({id:randomUUID(),storeId,taxClassId:tax.id,title:"Yeni eşleşme",slug:"yeni-eslesme"});assert.equal((await commit(filtered)).status,409);assert.ok(!(await row(ids[74])).tags.includes("Yeni"));
 });
 throw rollback;
 });}catch(e){if(e!==rollback)throw e;}finally{await base.close();}
});
