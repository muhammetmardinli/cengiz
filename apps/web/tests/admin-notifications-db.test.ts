import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {test} from "node:test";
import {and,eq,sql} from "drizzle-orm";
import * as db from "@cengiz/db";
import {permissionsFor} from "@cengiz/auth";
import {encryptPayload} from "@cengiz/integrations";
import {notificationFeed,changeNotification} from "../src/lib/admin-notifications";
import type {AdminContext} from "../src/lib/admin-model";

test("IP-36 durable notifications, stock episodes, per-person reads, roles and source rollback",async t=>{
 const client=db.createDatabaseClient("test"),cleanup=db.createDatabaseClient("test","migration");
 const scoped:string[]=[];
 t.after(async()=>{try{for(const id of scoped){for(const table of ["integration_outbox","integration_requests","refund_requests","return_requests","orders","checkout_intents","checkout_quotes","cart_items","carts","support_messages","support_tickets","privacy_requests","inventory_movements","inventory_balances","variant_prices","product_variants","product_paths","products","tax_classes","admin_notification_reads","audit_events"])await cleanup.db.execute(sql`DELETE FROM ${sql.identifier(table)} WHERE store_id=${id}`);await cleanup.db.delete(db.stores).where(eq(db.stores.id,id));}}finally{await client.close();await cleanup.close();}});
 async function fixture(label:string){const [store]=await client.db.insert(db.stores).values({code:"ip36-"+randomUUID(),name:"Bildirim "+label}).returning();scoped.push(store.id);const [tax]=await client.db.insert(db.taxClasses).values({storeId:store.id,name:"Test",basisPoints:2000}).returning();const [product]=await client.db.insert(db.products).values({id:randomUUID(),storeId:store.id,taxClassId:tax.id,title:"Ürün "+label,slug:"urun-"+label}).returning();const [variant]=await client.db.insert(db.productVariants).values({id:randomUUID(),storeId:store.id,productId:product.id,sku:"IP36-"+label.toUpperCase(),values:[],combinationKey:"[]"}).returning();await client.db.insert(db.inventoryBalances).values({storeId:store.id,variantId:variant.id,physical:6});return {store,variant};}
 const a=await fixture("a"),b=await fixture("b");
 const owner:AdminContext={storeId:a.store.id,storeName:a.store.name,name:"Test",email:"owner@example.invalid",role:"owner",permissions:[...permissionsFor("owner")],logoId:null,modules:["support"],settingsVersion:1};
 const employee={...owner,email:"staff@example.invalid",role:"employee" as const,permissions:["operations.read","products.read"] as AdminContext["permissions"]};
 const other={...owner,storeId:b.store.id};
 const stock=(n:number)=>client.db.update(db.inventoryBalances).set({physical:n}).where(and(eq(db.inventoryBalances.storeId,a.store.id),eq(db.inventoryBalances.variantId,a.variant.id)));
 const feed=(kind="all",tab="unread",context=owner,page=1)=>notificationFeed(context,{kind,tab,page},"test");
 const mark=(item:{id:string;revision:number},read=true,context=owner)=>changeNotification(context,{action:"read",items:[{id:item.id,revision:item.revision}],read},"test");
 {
  await t.test("stock 6→5→0→10→0, no duplicate noise, stale reads and threshold isolation",async()=>{
   assert.equal((await feed("stock")).total,0);await stock(5);const first=(await feed("stock")).items[0];assert.equal(first.priority,"attention");await mark(first);assert.equal((await feed("stock")).total,0);assert.equal((await feed("stock","unread",employee)).total,1);
   await stock(4);assert.equal((await feed("stock")).total,0);await stock(0);const out=(await feed("stock")).items[0];assert.equal(out.id,first.id);assert.equal(out.priority,"critical");assert.ok(out.revision>first.revision);await assert.rejects(mark(first),/NOTIFICATION_CHANGED/);
   await stock(10);assert.equal((await feed("stock")).total,0);assert.equal((await feed("stock","all")).items[0].resolved,true);await stock(0);const again=(await feed("stock")).items[0];assert.ok(again.revision>out.revision);
   await mark(again);await client.db.transaction(async tx=>{await tx.update(db.productVariants).set({active:false,retired:true}).where(eq(db.productVariants.id,a.variant.id));await tx.update(db.productVariants).set({active:true,retired:false}).where(eq(db.productVariants.id,a.variant.id));});assert.equal((await feed("stock")).total,0,"temporary retirement within a catalogue save must not reopen stock warnings");
   await stock(3);await changeNotification(owner,{action:"threshold",value:0},"test");assert.equal((await feed("stock")).total,0);await changeNotification(owner,{action:"threshold",value:5},"test");assert.equal((await feed("stock")).total,1);await assert.rejects(changeNotification(employee,{action:"threshold",value:10},"test"),/FORBIDDEN/);
   await client.db.update(db.inventoryBalances).set({physical:0}).where(eq(db.inventoryBalances.variantId,b.variant.id));const foreign=(await feed("stock","unread",other)).items[0];await assert.rejects(mark(foreign),/NOTIFICATION_NOT_FOUND/);
  });
  await t.test("customer messages reopen a single support event, internal notes do not",async()=>{
   const [ticket]=await client.db.insert(db.supportTickets).values({storeId:a.store.id,subject:"Beden sorusu",createdBy:"customer:test"}).returning();const initial=(await feed("support")).items[0];await mark(initial);
   await client.db.insert(db.supportMessages).values({storeId:a.store.id,ticketId:ticket.id,kind:"note",body:"İç not",authorRef:"staff"});assert.equal((await feed("support")).total,0);
   await client.db.insert(db.supportMessages).values({storeId:a.store.id,ticketId:ticket.id,kind:"customer",body:"Yeni mesaj",authorRef:"customer"});const next=(await feed("support")).items[0];assert.equal(next.id,initial.id);assert.ok(next.revision>initial.revision);assert.equal((await feed("support","all")).total,1);assert.equal((await feed("support","all",employee)).total,0);await mark(next);await mark(next,false);assert.equal((await feed("support")).total,1);
   await assert.rejects(client.db.transaction(async tx=>{await tx.insert(db.supportTickets).values({storeId:a.store.id,subject:"Geri alınacak",createdBy:"customer"});throw Error("ROLLBACK");}),/ROLLBACK/);assert.equal((await feed("support","all")).total,1);
  });
  await t.test("new order, paid callback dedupe, refund/return/privacy and role separation",async()=>{
   const [cart]=await client.db.insert(db.carts).values({storeId:a.store.id,expiresAt:new Date(Date.now()+86400000)}).returning();const [quote]=await client.db.insert(db.checkoutQuotes).values({storeId:a.store.id,cartId:cart.id,cartVersion:1,snapshot:{},payableMinor:1000n,expiresAt:new Date(Date.now()+60000)}).returning();const [intent]=await client.db.insert(db.checkoutIntents).values({storeId:a.store.id,cartId:cart.id,quoteId:quote.id,idempotencyKey:randomUUID(),snapshot:{}}).returning();const [order]=await client.db.insert(db.orders).values({storeId:a.store.id,cartId:cart.id,checkoutIntentId:intent.id,payableMinor:1000n,addressSnapshot:{},quoteSnapshot:{},consentSnapshot:{}}).returning();
   assert.equal((await feed("order","unread",employee)).total,1);await client.db.update(db.orders).set({paymentStatus:"paid"}).where(eq(db.orders.id,order.id));await client.db.update(db.orders).set({paymentStatus:"paid"}).where(eq(db.orders.id,order.id));assert.equal((await feed("payment")).total,1);
   await client.db.update(db.orders).set({paymentStatus:"review"}).where(eq(db.orders.id,order.id));assert.equal((await feed("payment","all",employee)).total,1);assert.equal((await feed("payment","all")).total,2);
   await client.db.insert(db.returnRequests).values({storeId:a.store.id,orderId:order.id,idempotencyKey:randomUUID(),reason:"Test iade talebi",createdBy:"customer"});assert.equal((await feed("return")).total,1);assert.equal((await feed("return","all",employee)).total,0);
   const [refund]=await client.db.insert(db.refundRequests).values({storeId:a.store.id,orderId:order.id,idempotencyKey:randomUUID(),reason:"Test",requestedAmountMinor:100n,requestedBy:"staff"}).returning();assert.equal((await feed("refund")).total,1);await client.db.update(db.refundRequests).set({status:"succeeded"}).where(eq(db.refundRequests.id,refund.id));assert.equal((await feed("refund")).total,0);
   await client.db.insert(db.privacyRequests).values({storeId:a.store.id,subjectRef:"customer:test",requestRef:randomUUID()});assert.equal((await feed("privacy")).total,1);assert.equal((await feed("privacy","all",employee)).total,0);
   const [request]=await client.db.insert(db.integrationRequests).values({storeId:a.store.id,kind:"mail",dedupeHash:randomUUID(),payloadHash:"0".repeat(64),envelope:encryptPayload("1".repeat(64),"ip36-fixture",{synthetic:true})}).returning();const [outbox]=await client.db.insert(db.integrationOutbox).values({storeId:a.store.id,requestId:request.id,correlationId:randomUUID(),kind:"mail",status:"failed"}).returning();assert.equal((await feed("delivery")).total,1);assert.equal((await feed("delivery","all",employee)).total,0);await client.db.update(db.integrationOutbox).set({status:"delivered"}).where(eq(db.integrationOutbox.id,outbox.id));assert.equal((await feed("delivery")).total,0);
  });
  await t.test("more than 50 notifications paginate; bulk read covers only supplied revisions",async()=>{
   await client.db.insert(db.adminNotifications).values(Array.from({length:65},(_,i)=>({storeId:a.store.id,eventKey:"page:"+i,kind:"order",sourceId:randomUUID(),requiredPermission:"operations.read",priority:"info",title:"Sayfalama "+i,message:"Test",href:"/yonetim/siparisler"})));
   const first=await feed("order"),second=await feed("order","unread",owner,2),third=await feed("order","unread",owner,3);assert.equal(first.items.length,30);assert.equal(second.items.length,30);assert.equal(new Set([...first.items,...second.items,...third.items].map(x=>x.id)).size,66);
   await changeNotification(owner,{action:"read",items:first.items.map(({id,revision})=>({id,revision})),read:true},"test");assert.equal((await feed("order")).total,36);assert.equal((await feed("order","unread",employee)).total,66);
  });
 }
});
