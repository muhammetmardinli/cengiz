import { and, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { createDatabaseClient, mediaDerivatives, mediaAssets } from "@cengiz/db";
import type { FileReference, FileStorage } from "@cengiz/integrations";
import { clothingSchema, defaultClothing, storefrontQuerySchema, type PublicCard, type PublicCategory, type PublicImage, type PublicProduct, type StorefrontQuery } from "./storefront-contracts";
import {searchProductIds} from "./search";
import { ruleGroupSchema } from "./grouping-contracts";
import { compileRules, type Executor } from "./grouping-query";
type Client=ReturnType<typeof createDatabaseClient>;
type Row=Record<string,unknown>;
export class StorefrontError extends Error{constructor(public code:string,public status=400){super(code);}}
const rows=async<T=Row>(db:Executor,query:SQL)=>(await db.execute(query)).rows as T[];
const pid=sql`"products"."id"`;
export function createStorefrontCatalog({client,storeId,storage,clock=()=>performance.now()}:{client:Client;storeId:string;storage:FileStorage;clock?:()=>number}){
 const visible=sql`"products".store_id=${storeId} AND "products".status='published' AND coalesce((SELECT true FROM product_variants v WHERE v.store_id=${storeId} AND v.product_id=${pid} AND v.active AND NOT v.retired AND coalesce((SELECT vp.amount_minor>0 FROM variant_prices vp WHERE vp.store_id=${storeId} AND vp.variant_id=v.id),false) LIMIT 1),false) AND coalesce((SELECT true FROM product_media pm JOIN media_assets a ON a.store_id=pm.store_id AND a.id=pm.asset_id WHERE pm.store_id=${storeId} AND pm.product_id=${pid} AND pm.role='cover' AND a.status='ready' ORDER BY pm.position LIMIT 1),false)`;
 const available=sql`greatest(coalesce(b.physical,0)-coalesce(b.unsellable,0)-coalesce(b.reserved,0),0)`;
 function variants(q:StorefrontQuery){return sql`v.store_id=${storeId} AND v.product_id=${pid} AND v.active AND NOT v.retired AND vp.amount_minor>0
 ${q.size.length?sql`AND EXISTS(SELECT 1 FROM jsonb_array_elements("products".options) WITH ORDINALITY o(value,n) WHERE lower(o.value->>'name') IN ('beden','size','numara') AND v.option_values->>(o.n::int-1) IN (${sql.join(q.size.map(v=>sql`${v}`),sql`,`)}))`:sql``}
 ${q.color.length?sql`AND EXISTS(SELECT 1 FROM jsonb_array_elements("products".options) WITH ORDINALITY o(value,n) WHERE lower(o.value->>'name') IN ('renk','color','colour') AND v.option_values->>(o.n::int-1) IN (${sql.join(q.color.map(v=>sql`${v}`),sql`,`)}))`:sql``}
 ${q.min?sql`AND vp.amount_minor>=${q.min}::bigint`:sql``}${q.max?sql`AND vp.amount_minor<=${q.max}::bigint`:sql``}
 ${q.inStock||q.size.length||q.color.length?sql`AND ${available}>0`:sql``}`;}
 const variantFrom=sql`FROM product_variants v JOIN LATERAL(SELECT vp.amount_minor,vp.compare_at_minor FROM variant_prices vp WHERE vp.store_id=${storeId} AND vp.variant_id=v.id LIMIT 1) vp ON true LEFT JOIN LATERAL(SELECT b.physical,b.unsellable,b.reserved FROM inventory_balances b WHERE b.store_id=${storeId} AND b.variant_id=v.id LIMIT 1) b ON true`;

 // Coalesce concurrent refreshes of this store’s public sales ranking.
 const salesCacheMs=5000;
 let salesCache:{until:number;query:SQL}|undefined,salesInFlight:Promise<SQL>|undefined;
 async function recentSales():Promise<SQL>{
  if(salesCache&&salesCache.until>clock())return salesCache.query;
  if(!salesInFlight)salesInFlight=(async()=>{
   const data=await rows<{product_id:string;sold:string}>(client.db,sql`SELECT sv.product_id,sum(oi.quantity)::text sold FROM orders ord JOIN order_items oi ON oi.store_id=ord.store_id AND oi.order_id=ord.id JOIN product_variants sv ON sv.store_id=oi.store_id AND sv.id=oi.variant_id WHERE ord.store_id=${storeId} AND ord.payment_status='paid' AND ord.created_at>=now()-interval '30 days' GROUP BY sv.product_id`);
   const query=sql`WITH recent_sales AS MATERIALIZED(SELECT * FROM jsonb_to_recordset(${JSON.stringify(data)}::jsonb) AS score(product_id uuid,sold bigint))`;
   salesCache={until:clock()+salesCacheMs,query};return query;
  })().finally(()=>{salesInFlight=undefined;});
  return salesInFlight;
 }
 async function filters(db:Executor,q:StorefrontQuery,searchIds:string[]=[] ){
  const f:SQL[]=[visible];
  if(q.department)f.push(sql`"products".storefront->'departments' ? ${q.department}`);

  if(q.newOnly)f.push(sql`"products".first_published_at>=now()-interval '30 days'`);
  if(q.q)f.push(searchIds.length?sql`${pid}=ANY(${"{"+searchIds.join(",")+"}"}::uuid[])`:sql`false`);
  if(q.categoryId){
   f.push(sql`EXISTS(WITH RECURSIVE parents AS(SELECT id,parent_id,status FROM categories WHERE store_id=${storeId} AND id=${q.categoryId} UNION ALL SELECT c.id,c.parent_id,c.status FROM categories c JOIN parents a ON a.parent_id=c.id WHERE c.store_id=${storeId}) SELECT 1 FROM parents WHERE id=${q.categoryId} AND NOT EXISTS(SELECT 1 FROM parents WHERE status<>'published'))`);
   f.push(sql`EXISTS(WITH RECURSIVE children AS(SELECT id FROM categories WHERE store_id=${storeId} AND id=${q.categoryId} AND status='published' UNION ALL SELECT c.id FROM categories c JOIN children d ON c.parent_id=d.id WHERE c.store_id=${storeId} AND c.status='published') SELECT 1 FROM product_categories pc JOIN children d ON d.id=pc.category_id WHERE pc.store_id=${storeId} AND pc.product_id=${pid})`);
  }
  if(q.collectionId){const [c]=await rows<{type:string;rules:unknown}>(db,sql`SELECT type,rules FROM collections WHERE store_id=${storeId} AND id=${q.collectionId} AND status='published'`);if(!c)f.push(sql`false`);else f.push(c.type==="manual"?sql`EXISTS(SELECT 1 FROM collection_items ci WHERE ci.store_id=${storeId} AND ci.collection_id=${q.collectionId} AND ci.product_id=${pid})`:compileRules(ruleGroupSchema.parse(c.rules)));}
  return sql.join(f,sql` AND `);
 }
 const cover=sql`(SELECT json_build_object('id',a.id,'alt',pm.alt_text,'variantId',pm.variant_id,'width',coalesce(d.width,a.width),'height',coalesce(d.height,a.height),'alternate',(SELECT jsonb_build_object('id',a2.id,'alt',pm2.alt_text,'variantId',pm2.variant_id,'width',a2.width,'height',a2.height) FROM product_media pm2 JOIN media_assets a2 ON a2.store_id=pm2.store_id AND a2.id=pm2.asset_id WHERE pm2.store_id=pm.store_id AND pm2.product_id=pm.product_id AND pm2.id<>pm.id AND a2.status='ready' ORDER BY pm2.position LIMIT 1),'sources',(SELECT jsonb_object_agg(md.kind,jsonb_build_object('width',md.width,'height',md.height)) FROM media_derivatives md WHERE md.store_id=a.store_id AND md.asset_id=a.id)) FROM product_media pm JOIN media_assets a ON a.store_id=pm.store_id AND a.id=pm.asset_id LEFT JOIN media_derivatives d ON d.store_id=a.store_id AND d.asset_id=a.id AND d.kind='medium' WHERE pm.store_id=${storeId} AND pm.product_id=${pid} AND pm.role='cover' AND a.status='ready' ORDER BY pm.position LIMIT 1)`;
 async function list(input:unknown,{cumulative=false,productIds,searchLimit}:{cumulative?:boolean;productIds?:string[];searchLimit?:number}={}){
  const q=storefrontQuerySchema.parse(input);const search=q.q?await searchProductIds(client.db,storeId,q.q):null;if(search&&searchLimit)search.ids=search.ids.slice(0,Math.max(1,Math.min(24,searchLimit)));
  // The five-second cache contains only sales scores; stock, prices and publication stay live.
  // Resolve it before opening the page transaction so a cold refresh cannot exhaust the pool.
  const sales=q.sort==="bestsellers"?await recentSales():null;
  const read=async(tx:Executor)=>{
   const base=await filters(tx,q,search?.ids),match=variants(q);
   const scope=productIds?(productIds.length?sql`${pid} IN (${sql.join(productIds.map(v=>sql`${z.uuid().parse(v)}::uuid`),sql`,`)})`:sql`false`):sql`true`;
   const order=q.q&&q.sort==="recommended"&&search?.ids.length?sql`array_position(${"{"+search.ids.join(",")+"}"}::uuid[],id) ASC`:q.sort==="price_low"?sql`min_price ASC`:q.sort==="price_high"?sql`min_price DESC`:q.sort==="bestsellers"?sql`__sold DESC`:q.sort==="recommended"&&q.collectionId?sql`(SELECT position FROM collection_items ci WHERE ci.store_id=${storeId} AND ci.collection_id=${q.collectionId} AND ci.product_id=${pid}) ASC NULLS LAST, "products".first_published_at DESC NULLS LAST`:sql`"products".first_published_at DESC NULLS LAST`;
   // Hash joins and grouped variant facts avoid per-product scans of materialized CTEs.
   const [result]=await rows<{total:number;items:PublicCard[];facets:{sizes:string[]|null;colors:string[]|null}}>(tx,sql`
    ${sales?sql`${sales},`:sql`WITH`}
    eligible_products AS MATERIALIZED(
     SELECT "products".id,"products".title,"products".slug,"products".options,"products".first_published_at ${q.sort==="bestsellers"?sql`,rs.sold __sold`:sql``}
     FROM products ${q.sort==="bestsellers"?sql`JOIN recent_sales rs ON rs.product_id=${pid} AND rs.sold>0`:sql``} WHERE ${base}
    ),
    variant_facts AS MATERIALIZED(
     SELECT v.product_id,min(vp.amount_minor) min_price,max(vp.amount_minor) max_price,bool_or(${available}>0) available
     ${variantFrom} JOIN eligible_products "products" ON "products".id=v.product_id WHERE ${match} GROUP BY v.product_id
    ),
    matched_products AS MATERIALIZED(
     SELECT "products".*,f.min_price,f.max_price,f.available FROM eligible_products "products" JOIN variant_facts f ON f.product_id=${pid} WHERE ${scope}
    ),
    page_items AS(
     SELECT id,title,slug,min_price::text "priceMinor",max_price::text "maxMinor",${cover} image,available,first_published_at::text "firstPublishedAt",row_number() OVER(ORDER BY ${order},id ASC) __position
     FROM matched_products "products" ORDER BY ${order},id ASC LIMIT ${cumulative?Math.min(q.page*24,2400):24} OFFSET ${cumulative?0:(q.page-1)*24}
    ),
    option_groups AS(SELECT DISTINCT options FROM eligible_products),
    opts AS(SELECT o.value->>'name' name,jsonb_array_elements_text(o.value->'values') value FROM option_groups CROSS JOIN LATERAL jsonb_array_elements(options) o(value))
    SELECT (SELECT count(*)::int FROM matched_products) total,
     (SELECT coalesce(jsonb_agg(to_jsonb(page_items)-'__position' ORDER BY __position),'[]'::jsonb) FROM page_items) items,
     jsonb_build_object('sizes',array_agg(DISTINCT value ORDER BY value) FILTER(WHERE lower(name) IN ('beden','size','numara')),'colors',array_agg(DISTINCT value ORDER BY value) FILTER(WHERE lower(name) IN ('renk','color','colour'))) facets FROM opts
   `);
   return {items:result.items,total:result.total,page:q.page,pageSize:24,hasMore:q.page*24<result.total,facets:{sizes:result.facets.sizes??[],colors:result.facets.colors??[]},query:q,search:search?{adjusted:result.items.length>0&&search.adjusted,suggestion:search.adjusted?result.items[0]?.title??null:null,limited:search.limited}:null};
  };
  // A single SELECT already shares one snapshot. Collection rules need the extra read in the same transaction.
  return q.collectionId?client.db.transaction(read,{isolationLevel:"repeatable read",accessMode:"read only"}):read(client.db);
 }
 async function product(slug:string):Promise<{product:PublicProduct;redirect:boolean}|null>{
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>160)return null;
  return client.db.transaction(async tx=>{
   const [p]=await rows<Row>(tx,sql`SELECT id,title,slug,description,brand,options,storefront,"seo_title","seo_description",updated_at,first_published_at,${cover} image FROM products WHERE ${visible} AND (slug=${slug} OR EXISTS(SELECT 1 FROM product_paths pp WHERE pp.store_id=${storeId} AND pp.product_id=${pid} AND pp.slug=${slug})) LIMIT 1`);
   if(!p)return null;
   const units=await rows<{id:string;sku:string;values:string[];priceMinor:string;compareAtMinor:string|null;available:number}>(tx,sql`SELECT v.id,v.sku,v.option_values values,vp.amount_minor::text "priceMinor",vp.compare_at_minor::text "compareAtMinor",${available} available ${variantFrom} WHERE v.store_id=${storeId} AND v.product_id=${p.id}::uuid AND v.active AND NOT v.retired AND vp.amount_minor>0 ORDER BY v.sku`);
   if(!units.length)return null;
   const images=await rows<PublicImage>(tx,sql`SELECT a.id,pm.alt_text alt,pm.variant_id "variantId",coalesce(d.width,a.width) width,coalesce(d.height,a.height) height,(SELECT jsonb_object_agg(md.kind,jsonb_build_object('width',md.width,'height',md.height)) FROM media_derivatives md WHERE md.store_id=a.store_id AND md.asset_id=a.id) sources FROM product_media pm JOIN media_assets a ON a.store_id=pm.store_id AND a.id=pm.asset_id LEFT JOIN media_derivatives d ON d.store_id=a.store_id AND d.asset_id=a.id AND d.kind='large' WHERE pm.store_id=${storeId} AND pm.product_id=${p.id}::uuid AND a.status='ready' ORDER BY (pm.role='cover') DESC,pm.position,pm.id`);
   const prices=units.map(v=>BigInt(v.priceMinor));const min=prices.reduce((a,b)=>a<b?a:b),max=prices.reduce((a,b)=>a>b?a:b);
   return {redirect:p.slug!==slug,product:{id:String(p.id),title:String(p.title),slug:String(p.slug),description:String(p.description),brand:String(p.brand),seoTitle:String(p.seo_title),seoDescription:String(p.seo_description),updatedAt:new Date(p.updated_at as Date).toISOString(),firstPublishedAt:p.first_published_at?new Date(p.first_published_at as Date).toISOString():null,options:p.options as PublicProduct["options"],clothing:clothingSchema.parse(p.storefront??defaultClothing()),variants:units,images,image:p.image as PublicImage,priceMinor:String(min),maxMinor:String(max),available:units.some(v=>v.available>0)}};
  },{isolationLevel:"repeatable read",accessMode:"read only"});
 }
 async function categories(department?:"kadin"|"erkek"):Promise<PublicCategory[]>{
  const [result]=await rows<{data:Row[]}>(client.db,sql`
   WITH RECURSIVE active_categories AS MATERIALIZED(
    SELECT id,parent_id,name,slug,description,seo_title,seo_description,image_asset_id,image_alt,departments,page_mode,menu_visible,home_visible,image_focal_x,image_focal_y,position,updated_at FROM categories WHERE store_id=${storeId} AND status='published'
   ),tree(root,id,path) AS(
    SELECT id,id,ARRAY[id] FROM active_categories UNION ALL SELECT t.root,c.id,t.path||c.id FROM tree t JOIN active_categories c ON c.parent_id=t.id WHERE NOT c.id=ANY(t.path)
   ),eligible AS(SELECT id FROM products WHERE ${visible} ${department?sql`AND "products".storefront->'departments' ? ${department}`:sql``}),
   counts AS(SELECT t.root id,count(DISTINCT pc.product_id)::int n FROM tree t JOIN product_categories pc ON pc.store_id=${storeId} AND pc.category_id=t.id JOIN eligible p ON p.id=pc.product_id GROUP BY t.root)
   SELECT coalesce(jsonb_agg(to_jsonb(c)||jsonb_build_object('product_count',coalesce(counts.n,0)) ORDER BY c.position,c.name,c.id),'[]'::jsonb) data FROM active_categories c LEFT JOIN counts ON counts.id=c.id
  `);
  const data=result.data;
  const active=data.filter(c=>{let p=c;const seen=new Set();while(p.parent_id){if(seen.has(p.id))return false;seen.add(p.id);const parent=data.find(a=>a.id===p.parent_id);if(!parent)return false;p=parent;}return !department||(c.departments as string[]).includes(department);});
  return active.map(c=>{let path=String(c.slug),p=c;while(p.parent_id){p=data.find(a=>a.id===p.parent_id)!;path=p.slug+"/"+path;}return {id:String(c.id),parentId:c.parent_id as string|null,name:String(c.name),slug:String(c.slug),path,description:String(c.description),seoTitle:String(c.seo_title),seoDescription:String(c.seo_description),departments:c.departments as string[],pageMode:String(c.page_mode),updatedAt:new Date(c.updated_at as Date).toISOString(),menuVisible:Boolean(c.menu_visible),homeVisible:Boolean(c.home_visible),imageFocalX:Number(c.image_focal_x),imageFocalY:Number(c.image_focal_y),count:Number(c.product_count),image:c.image_asset_id?{id:String(c.image_asset_id),alt:String(c.image_alt),variantId:null,width:360,height:480}:null};});
 }
 async function categoryPath(slug:string,department:"kadin"|"erkek"){const all=await categories(department);const exact=all.find(c=>c.path===slug);if(exact)return {category:exact,redirect:false};const [old]=await rows<{category_id:string}>(client.db,sql`SELECT category_id FROM category_paths WHERE store_id=${storeId} AND slug=${slug.split("/").at(-1)??""}`);const c=old?all.find(c=>c.id===old.category_id):null;return c?{category:c,redirect:true}:null;}
 async function collections(department?:"kadin"|"erkek"):Promise<import("./storefront-contracts").PublicCollection[]>{const data=await rows<Row>(client.db,sql`SELECT id,name,slug,description,departments,menu_visible,home_visible,position,image_asset_id,image_alt,image_focal_x,image_focal_y,updated_at FROM collections WHERE store_id=${storeId} AND status='published' ${department?sql`AND departments ? ${department}`:sql``} ORDER BY position,name,id`);return data.map(c=>({id:String(c.id),name:String(c.name),slug:String(c.slug),description:String(c.description),departments:c.departments as string[],menuVisible:Boolean(c.menu_visible),homeVisible:Boolean(c.home_visible),position:Number(c.position),image:c.image_asset_id?{id:String(c.image_asset_id),alt:String(c.image_alt),variantId:null,width:1600,height:900}:null,imageFocalX:Number(c.image_focal_x),imageFocalY:Number(c.image_focal_y)}));}
 async function collection(slug:string){const [c]=await rows<Row>(client.db,sql`SELECT c.id,c.name,c.slug,c.description,c.seo_title,c.seo_description,c.departments,c.image_asset_id,c.image_alt FROM collections c WHERE c.store_id=${storeId} AND c.status='published' AND (c.slug=${slug} OR EXISTS(SELECT 1 FROM collection_paths old WHERE old.store_id=${storeId} AND old.collection_id=c.id AND old.slug=${slug})) LIMIT 1`);return c?{id:String(c.id),name:String(c.name),slug:String(c.slug),description:String(c.description),seoTitle:String(c.seo_title),seoDescription:String(c.seo_description),image:c.image_asset_id?{id:String(c.image_asset_id),alt:String(c.image_alt)}:null,departments:c.departments as ("kadin"|"erkek")[],redirect:c.slug!==slug}:null;}
 async function readMedia(assetId:string,kind:"small"|"medium"|"large",preview=false){
  z.uuid().parse(assetId);z.enum(["small","medium","large"]).parse(kind);
  const [access]=await rows<{id:string}>(client.db,sql`SELECT a.id FROM media_assets a WHERE a.store_id=${storeId} AND a.id=${assetId} AND a.status='ready' AND (${preview} OR EXISTS(SELECT 1 FROM product_media pm JOIN products ON products.store_id=pm.store_id AND products.id=pm.product_id WHERE pm.store_id=${storeId} AND pm.asset_id=a.id AND ${visible}) OR EXISTS(SELECT 1 FROM collections c WHERE c.store_id=${storeId} AND c.status='published' AND c.image_asset_id=a.id) OR EXISTS(SELECT 1 FROM categories c WHERE c.store_id=${storeId} AND c.status='published' AND c.image_asset_id=a.id AND NOT EXISTS(WITH RECURSIVE parents AS(SELECT id,parent_id,status FROM categories WHERE store_id=${storeId} AND id=c.id UNION ALL SELECT cc.id,cc.parent_id,cc.status FROM categories cc JOIN parents x ON x.parent_id=cc.id WHERE cc.store_id=${storeId}) SELECT 1 FROM parents WHERE status<>'published')) OR EXISTS(SELECT 1 FROM storefront_configs sc JOIN storefront_revisions r ON r.store_id=sc.store_id AND r.version=sc.published_version WHERE sc.store_id=${storeId} AND (r.document @> ${JSON.stringify({homeMedia:{galleryIds:[assetId]}})}::jsonb OR r.document @> ${JSON.stringify({sections:[{imageAssetId:assetId}]})}::jsonb OR r.document @> ${JSON.stringify({sections:[{mobileImageAssetId:assetId}]})}::jsonb)))`);
  if(!access)throw new StorefrontError("MEDIA_NOT_FOUND",404);
  const [d]=await client.db.select({reference:mediaDerivatives.reference}).from(mediaDerivatives).innerJoin(mediaAssets,and(eq(mediaAssets.storeId,storeId),eq(mediaAssets.id,mediaDerivatives.assetId))).where(and(eq(mediaDerivatives.storeId,storeId),eq(mediaDerivatives.assetId,assetId),eq(mediaDerivatives.kind,kind))).limit(1);
  if(!d)throw new StorefrontError("MEDIA_NOT_FOUND",404);
  return storage.read(d.reference as FileReference,{storeId,allowPrivate:false});
 }
 async function sitemap(){return rows<{slug:string;updatedAt:Date}>(client.db,sql`SELECT slug,updated_at "updatedAt" FROM products WHERE ${visible} ORDER BY id LIMIT 45000`);}
 return {list,product,categories,categoryPath,collections,collection,readMedia,sitemap};
}

