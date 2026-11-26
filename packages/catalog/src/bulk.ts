import {createHash,randomBytes,randomUUID} from "node:crypto";
import {and,asc,eq,inArray,notInArray,sql} from "drizzle-orm";
import {AccessError,createStaffService} from "@cengiz/auth";
import {createDatabaseClient,products,stores,categories,productCategories,collections,collectionItems,productVariants,variantPrices,auditEvents} from "@cengiz/db";
import {bulkCommandSchema,listQuerySchema,type BulkOperation,type BulkSelection,type BulkPreview} from "./contracts";
import {productScope} from "./product-query";
import type {CatalogMediaGateway} from "./service";
type Client=ReturnType<typeof createDatabaseClient>;
type Tx=Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
type Row=typeof products.$inferSelect;
type Snapshot={actor:string;selection:BulkSelection;operation:BulkOperation;rows:{id:string;version:number}[];targetVersion:number|null;tokenHash:string;until:number};
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
export function createBulkProducts({client,staff,storeId,media}:{client:Client;staff:ReturnType<typeof createStaffService>;storeId:string;media?:CatalogMediaGateway}){
 const previews=new Map<string,Snapshot>();
 async function select(tx:Tx,selection:BulkSelection){
  const scope=selection.kind==="ids"?and(eq(products.storeId,storeId),inArray(products.id,selection.items.map(i=>i.id))):(await productScope(tx,storeId,listQuerySchema.parse(selection.kind==="all"?{}:selection.query))).where;
  const where=selection.kind!=="ids"&&selection.excludeIds.length?and(scope,notInArray(products.id,selection.excludeIds)):scope;
  const rows=await tx.select().from(products).where(where).orderBy(asc(products.id)).limit(5001);
  if(rows.length>5000)throw new AccessError("BULK_LIMIT",409);
  if(!rows.length)throw new AccessError("BULK_EMPTY",409);
  if(selection.kind==="ids"&&(rows.length!==selection.items.length||rows.some(r=>selection.items.find(i=>i.id===r.id)?.version!==r.version)))throw new AccessError("STALE_SELECTION",409);
  return rows;
 }
 async function assess(tx:Tx,rows:Row[],op:BulkOperation){
  const issues:BulkPreview["issues"]=[],affected:string[]=[];let targetVersion:number|null=null;
  const ids=rows.map(r=>r.id);
  const memberships=op.kind==="category"?await tx.select().from(productCategories).where(and(eq(productCategories.storeId,storeId),inArray(productCategories.productId,ids))):[];
  const members=op.kind==="collection"?await tx.select().from(collectionItems).where(and(eq(collectionItems.storeId,storeId),eq(collectionItems.collectionId,op.id))):[];
  if(op.kind==="category"){
   const [target]=await tx.select().from(categories).where(and(eq(categories.storeId,storeId),eq(categories.id,op.id)));
   if(!target||op.mode==="add"&&target.status==="archived")throw new AccessError("CATEGORY_NOT_FOUND",404);targetVersion=target.version;
  }
  if(op.kind==="collection"){
   const [target]=await tx.select().from(collections).where(and(eq(collections.storeId,storeId),eq(collections.id,op.id)));
   if(!target||target.type!=="manual"||op.mode==="add"&&target.status==="archived")throw new AccessError("MANUAL_COLLECTION_REQUIRED",409);targetVersion=target.version;
   if(op.mode==="add"&&new Set([...members.map(m=>m.productId),...ids]).size>5000)throw new AccessError("BULK_LIMIT",409);
  }
  const units=op.kind==="status"&&op.value==="published"?await tx.select({productId:productVariants.productId,active:productVariants.active,amount:variantPrices.amountMinor}).from(productVariants).innerJoin(variantPrices,and(eq(variantPrices.storeId,storeId),eq(variantPrices.variantId,productVariants.id))).where(and(eq(productVariants.storeId,storeId),inArray(productVariants.productId,ids),eq(productVariants.retired,false))):[];
  for(const row of rows){
   let change=false,message="";
   if(op.kind==="status"){
    change=row.status!==op.value;
    if(change&&op.value==="published"){
     const active=units.filter(u=>u.productId===row.id&&u.active);
     const problems=[!row.description&&"Açıklama eksik",!active.length&&"Etkin varyant yok",active.some(u=>u.amount<=0n)&&"Pozitif satış fiyatı gerekli",!await media?.hasReadyCover(tx,storeId,row.id)&&"Hazır kapak görseli eksik"].filter(Boolean);
     message=problems.join(" · ");
    }
   }else if(op.kind==="tag"){
    change=op.mode==="add"?!row.tags.includes(op.value):row.tags.includes(op.value);
    if(change&&op.mode==="add"&&row.tags.length>=20)message="Bir üründe en fazla 20 etiket olabilir.";
   }else if(op.kind==="category"){
    const current=memberships.filter(m=>m.productId===row.id);change=op.mode==="add"?!current.some(m=>m.categoryId===op.id):current.some(m=>m.categoryId===op.id);
    if(change&&op.mode==="add"&&current.length>=30)message="Bir üründe en fazla 30 kategori olabilir.";
   }else change=op.mode==="add"?!members.some(m=>m.productId===row.id):members.some(m=>m.productId===row.id);
   if(change)affected.push(row.id);if(message)issues.push({id:row.id,title:row.title,message});
  }
  return {issues,affected,targetVersion,memberships,members};
 }
 async function run(headers:Headers,input:unknown){
  const cmd=bulkCommandSchema.parse(input);
  return client.db.transaction(async tx=>{
   await tx.select({id:stores.id}).from(stores).where(eq(stores.id,storeId)).for("update");
   const actor=await staff.requireStaff(headers,"products.write",storeId,tx);
   if(cmd.action==="bulk.preview"){
    const rows=await select(tx,cmd.selection),plan=await assess(tx,rows,cmd.operation),id=randomUUID(),token=randomBytes(32).toString("hex"),until=Date.now()+10*60_000;
    for(const [key,p] of previews)if(p.until<Date.now())previews.delete(key);
    if(previews.size>=32)previews.delete(previews.keys().next().value!);
    previews.set(id,{actor:actor.userId,selection:cmd.selection,operation:cmd.operation,rows:rows.map(r=>({id:r.id,version:r.version})),targetVersion:plan.targetVersion,tokenHash:hash(token),until});
    return {id,token,total:rows.length,affected:plan.affected.length,unchanged:rows.length-plan.affected.length,blocked:plan.issues.length,expiresAt:new Date(until).toISOString(),sample:rows.slice(0,8).map(r=>({id:r.id,title:r.title})),issues:plan.issues.slice(0,20)} satisfies BulkPreview;
   }
   // Store lock serializes replay with the first commit. Durable audit also covers lost responses.
   const [completed]=await tx.select().from(auditEvents).where(and(eq(auditEvents.storeId,storeId),eq(auditEvents.action,"catalog.bulk_completed"),eq(auditEvents.entityRef,cmd.id)));
   if(completed){if(completed.actorRef!==actor.userId||completed.summary.tokenHash!==hash(cmd.token))throw new AccessError("PREVIEW_EXPIRED",409);return {affected:Number(completed.summary.affected),replayed:true};}
   const snapshot=previews.get(cmd.id);
   if(!snapshot||snapshot.actor!==actor.userId||snapshot.until<Date.now()||snapshot.tokenHash!==hash(cmd.token))throw new AccessError("PREVIEW_EXPIRED",409);
   const rows=await select(tx,snapshot.selection);
   if(rows.length!==snapshot.rows.length||rows.some((r,i)=>r.id!==snapshot.rows[i].id||r.version!==snapshot.rows[i].version))throw new AccessError("STALE_SELECTION",409);
   const op=snapshot.operation,plan=await assess(tx,rows,op);
   if(plan.targetVersion!==snapshot.targetVersion)throw new AccessError("STALE_SELECTION",409);
   if(plan.issues.length)throw new AccessError("BULK_BLOCKED",409);
   let position=plan.members.reduce((max,m)=>Math.max(max,m.position+1),0);
   for(const row of rows.filter(r=>plan.affected.includes(r.id))){
    const patch:Partial<typeof products.$inferInsert>={version:row.version+1,updatedAt:new Date()};
    if(op.kind==="status"){patch.status=op.value;if(op.value==="published"&&!row.firstPublishedAt)patch.firstPublishedAt=new Date();}
    if(op.kind==="tag")patch.tags=op.mode==="add"?[...row.tags,op.value]:row.tags.filter(t=>t!==op.value);
    if(op.kind==="category"){
     if(op.mode==="add")await tx.insert(productCategories).values({storeId,productId:row.id,categoryId:op.id});
     else await tx.delete(productCategories).where(and(eq(productCategories.storeId,storeId),eq(productCategories.productId,row.id),eq(productCategories.categoryId,op.id)));
    }
    if(op.kind==="collection"){
     if(op.mode==="add")await tx.insert(collectionItems).values({storeId,collectionId:op.id,productId:row.id,position:position++});
     else await tx.delete(collectionItems).where(and(eq(collectionItems.storeId,storeId),eq(collectionItems.collectionId,op.id),eq(collectionItems.productId,row.id)));
    }
    await tx.update(products).set(patch).where(and(eq(products.storeId,storeId),eq(products.id,row.id)));
    await tx.insert(auditEvents).values({storeId,actorKind:"staff",actorRef:actor.userId,action:"catalog.bulk_item",entityKind:"product",entityRef:row.id,correlationId:cmd.id,summary:{kind:op.kind,version:String(row.version+1)}});
   }
   if(op.kind==="collection"&&plan.affected.length)await tx.update(collections).set({version:sql`${collections.version}+1`,updatedAt:new Date()}).where(and(eq(collections.storeId,storeId),eq(collections.id,op.id)));
   await tx.insert(auditEvents).values({storeId,actorKind:"staff",actorRef:actor.userId,action:"catalog.bulk_completed",entityKind:"product_batch",entityRef:cmd.id,correlationId:cmd.id,summary:{kind:op.kind,affected:String(plan.affected.length),selection:snapshot.selection.kind,tokenHash:snapshot.tokenHash}});
   return {affected:plan.affected.length,replayed:false};
  });
 }
 return {run};
}
