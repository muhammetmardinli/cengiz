import assert from "node:assert/strict";
import {test} from "node:test";
import {randomBytes,randomUUID} from "node:crypto";
import {eq} from "drizzle-orm";
import {createDatabaseClient,stores,taxClasses,products,productVariants,variantPrices,inventoryBalances,cartItems} from "@cengiz/db";
import {createCheckoutService} from "../src/service";
import {cleanupPurchaseFixture} from "./cleanup-purchase-fixture";
test("IP-30: five concurrent quotes release pool connections and recheck price/cart changes",{timeout:90000},async()=>{
 const client=createDatabaseClient("test"),cleanup=createDatabaseClient("test","migration"),storeId=randomUUID();
 const address={recipient:"Test Müşteri",phone:"05000000000",province:"İstanbul",district:"Kadıköy",line1:"Sentetik adres 12",line2:"",postalCode:"34710"};
 try{
  await client.db.insert(stores).values({id:storeId,code:"ip29-"+storeId,name:"IP30 pool regression"});const [tax]=await client.db.insert(taxClasses).values({storeId,name:"KDV",basisPoints:2000}).returning();
  const [product]=await client.db.insert(products).values({id:randomUUID(),storeId,taxClassId:tax.id,title:"Pool fixture",slug:"pool-fixture",status:"published"}).returning();const [variant]=await client.db.insert(productVariants).values({id:randomUUID(),storeId,productId:product.id,sku:"POOL-ORIGINAL",values:[],combinationKey:"original",weightGrams:100,lengthMm:100,widthMm:100,heightMm:100}).returning();await client.db.insert(variantPrices).values({storeId,variantId:variant.id,amountMinor:10000n});await client.db.insert(inventoryBalances).values({storeId,variantId:variant.id,physical:20});
  let beforeShipping:()=>Promise<unknown>=async()=>client.pool.query("SELECT 1");
  const service=createCheckoutService({client,storeId,reservations:{quoteShipping:async()=>{await beforeShipping();return {shippingMinor:"1000",shippingTaxBasisPoints:0,snapshot:{storeConfigVersion:1}};}}});
  const carts=[];for(let i=0;i<5;i++){const owner={kind:"guest" as const,token:randomBytes(32).toString("base64url")};const cart=await service.create(owner);const changed=await service.mutate({action:"add",owner,cartId:cart.id,version:cart.version,item:{variantId:variant.id,quantity:1}});carts.push({owner,cart:changed});}
  const outcomes=await Promise.all(carts.map(({owner,cart})=>service.quote({owner,cartId:cart.id,version:cart.version,address})));assert.equal(outcomes.length,5);for(const q of outcomes)assert.equal(q.quote.payableMinor,"11000");
  beforeShipping=()=>client.db.update(variantPrices).set({amountMinor:20000n}).where(eq(variantPrices.variantId,variant.id));
  const {owner,cart}=carts[0];await assert.rejects(()=>service.quote({owner,cartId:cart.id,version:cart.version,address}),/CART_CHANGED/);
  beforeShipping=()=>service.mutate({action:"set",owner,cartId:cart.id,version:cart.version,item:{variantId:variant.id,quantity:2}});
  await assert.rejects(()=>service.quote({owner,cartId:cart.id,version:cart.version,address}),/STALE_CART/);
  const extra=Array.from({length:100},(_,i)=>({id:randomUUID(),storeId,productId:product.id,sku:"POOL-"+i,values:[],combinationKey:"extra-"+i}));await client.db.insert(productVariants).values(extra);await client.db.insert(cartItems).values(extra.slice(0,99).map(v=>({storeId,cartId:cart.id,variantId:v.id,quantity:1})));
  await assert.rejects(()=>service.mutate({action:"add",owner,cartId:cart.id,version:cart.version+1,item:{variantId:extra[99].id,quantity:1}}),/CART_LINE_LIMIT/);
 }finally{await cleanupPurchaseFixture(cleanup,storeId);await client.close();await cleanup.close();}
});
