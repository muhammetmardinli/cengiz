import "server-only";
import {indexingAllowed} from "./seo-contracts";
import {cache} from "react";
import {and,eq,sql} from "drizzle-orm";
import {serverEnvironment} from "@cengiz/config";
import {createDatabaseClient,stores,storeConfigVersions,storeLogos,contentDocuments,contentRevisions} from "@cengiz/db";
import {catalogRuntime} from "@cengiz/catalog/runtime";
import {storefrontContentRuntime} from "@cengiz/content/storefront-runtime";
import type {StorefrontTarget} from "@cengiz/content/storefront-contracts";
import {integrationEnvironment} from "@cengiz/integrations/runtime";
import {localFileStorage,type FileReference} from "@cengiz/integrations";
export const publicCatalog=cache(async()=>(await catalogRuntime()).storefront);
let db:ReturnType<typeof createDatabaseClient>|undefined;
export function storeClient(){return db??=createDatabaseClient("development");}
export const storeIdentity=cache(async()=>{const env=serverEnvironment();const [s]=await storeClient().db.select().from(stores).where(eq(stores.code,env.STORE_CODE!));if(!s)throw Error("STORE_NOT_CONFIGURED");const [v]=await storeClient().db.select().from(storeConfigVersions).where(and(eq(storeConfigVersions.storeId,s.id),eq(storeConfigVersions.version,s.configVersion)));const contact=v?.privateSettings?.contact as {email?:string;phone?:string}|undefined;return {id:s.id,name:s.name,origin:env.APP_ORIGIN!,indexingEnabled:indexingAllowed(env.APP_ORIGIN!,env.STOREFRONT_INDEXING),logoId:(v?.publicSettings?.logoId as string|null)??null,contact:{email:contact?.email??"",phone:contact?.phone??""}};});
export const liveTheme=cache(async()=>(await storefrontContentRuntime()).published());
export const liveCategories=cache(async(department?:"kadin"|"erkek")=>(await publicCatalog()).categories(department));
export async function targetHref(t:StorefrontTarget){if(t.kind==="department")return "/"+t.department;if(t.kind==="products")return "/"+t.department+"/tum-urunler";if(t.kind==="category"){const c=(await liveCategories(t.department)).find(c=>c.id===t.id);return c?"/"+t.department+"/"+c.path:null;}const s=await storeIdentity();if(t.kind==="collection"){const r=await storeClient().db.execute(sql`SELECT slug FROM collections WHERE store_id=${s.id} AND id=${t.id} AND status='published' AND departments ? ${t.department}`);return r.rows[0]?"/koleksiyon/"+r.rows[0].slug+"?bolum="+t.department:null;}const r=await storeClient().db.execute(sql`SELECT 1 FROM content_documents d JOIN content_revisions r ON r.store_id=d.store_id AND r.document_id=d.id WHERE d.store_id=${s.id} AND d.kind='page' AND d.publication_enabled AND d.key=${t.key} AND d.published_revision_id IS NOT NULL AND r.effective_at<=now() LIMIT 1`);return r.rows.length?"/sayfa/"+t.key:null;}
export async function activeLegal(key:string){const s=await storeIdentity();const rows=await storeClient().db.select({id:contentRevisions.id,title:contentRevisions.title,body:contentRevisions.body}).from(contentDocuments).innerJoin(contentRevisions,and(eq(contentRevisions.storeId,contentDocuments.storeId),eq(contentRevisions.documentId,contentDocuments.id))).where(and(eq(contentDocuments.storeId,s.id),eq(contentDocuments.key,key),eq(contentDocuments.kind,"legal"),eq(contentDocuments.publicationEnabled,true),sql`${contentDocuments.publishedRevisionId} IS NOT NULL AND ${contentRevisions.effectiveAt}<=now()`)).orderBy(sql`${contentRevisions.effectiveAt} DESC,${contentRevisions.version} DESC`).limit(1);return rows[0]??null;}
export async function publicLogo(id:string){const s=await storeIdentity();if(s.logoId!==id)return null;const [logo]=await storeClient().db.select().from(storeLogos).where(and(eq(storeLogos.storeId,s.id),eq(storeLogos.id,id)));return logo?localFileStorage(integrationEnvironment().storageDirectory).read(logo.reference as FileReference,{storeId:s.id,allowPrivate:false}):null;}
export function safeJson(value:unknown){return JSON.stringify(value).replaceAll("<","\\u003c");}

