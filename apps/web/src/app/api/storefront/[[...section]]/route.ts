import {limitPublicSearch} from "@/lib/storefront-search";
import {randomUUID} from "node:crypto";
import {and,desc,eq,sql} from "drizzle-orm";
import {z} from "zod";
import {AccessError} from "@cengiz/auth";
import {CheckoutError} from "@cengiz/checkout";
import {staffRuntime} from "@cengiz/auth/runtime";
import {catalogRuntime} from "@cengiz/catalog/runtime";
import {contentRuntime} from "@cengiz/content/runtime";
import {storefrontContentRuntime} from "@cengiz/content/storefront-runtime";
import {analyticsInputSchema} from "@cengiz/content/storefront-contracts";
import {customerRuntime} from "@cengiz/customers/runtime";
import {returnRuntime} from "@cengiz/checkout/return-runtime";
import {mediaAssets,products,categories,collections,contentDocuments,consentDecisions,storefrontEvents} from "@cengiz/db";
import {publicCatalog,storeIdentity,storeClient,activeLegal} from "@/lib/storefront";
import {queryInput} from "@/lib/storefront-query";
import {json,body,cookie,setCookie,failure} from "@/lib/storefront-http";
import {cartRead,cartAdd} from "@/lib/storefront-cart";
import {purchaseGet,purchasePost,mutateStoreCart} from "@/lib/storefront-purchase";
export const runtime="nodejs";
export const dynamic="force-dynamic";
async function consent(request:Request){const id=cookie(request,"sf-consent");if(!id||!z.uuid().safeParse(id).success)return null;const s=await storeIdentity();const [c]=await storeClient().db.select().from(consentDecisions).where(and(eq(consentDecisions.storeId,s.id),eq(consentDecisions.subjectRef,"web:"+id),eq(consentDecisions.purpose,"analytics"))).orderBy(desc(consentDecisions.occurredAt)).limit(1);return c;}
export async function GET(request:Request,{params}:{params:Promise<{section?:string[]}>}){try{const route=(await params).section?.join("/")??"";const url=new URL(request.url);
 if(route==="purchase"||route==="purchase/result")return await purchaseGet(request,route.endsWith("/result"));
 if(route==="catalog"||route==="search"){const input=queryInput(url.searchParams);if(input.q)await limitPublicSearch();const result=await(await publicCatalog()).list(input,route==="search"?{searchLimit:6}:{});return json(route==="search"?{items:result.items.slice(0,6),total:result.total,search:result.search}:result);}
 if(route==="cart"){try{return json(await cartRead(request));}catch(e){if(e instanceof CheckoutError&&e.code==="CART_EXPIRED")return setCookie(json({version:0,count:0,items:[],subtotalMinor:"0"}),"sf-cart","",0);throw e;}}
 if(route==="consent")return json({decision:(await consent(request))?.decision??null,available:!!await activeLegal("cookie_notice")});
 if(route==="customer"){const c=await customerRuntime();if(url.searchParams.has("orderId"))return json(await c.portal.detail(request.headers,url.searchParams.get("orderId")!,cookie(request,"sf-guest")));const overview=await c.portal.overview(request.headers,cookie(request,"sf-guest"),z.coerce.number().int().min(1).max(1000).parse(url.searchParams.get("page")??1));return json({...overview,marketingAvailable:!!await activeLegal("marketing_notice")});}
 if(route==="preview-media"){await(await staffRuntime()).requireStaff(request.headers,"content.publish",(await storeIdentity()).id);const bytes=await(await publicCatalog()).readMedia(z.uuid().parse(url.searchParams.get("id")),z.enum(["small","medium","large"]).parse(url.searchParams.get("kind")??"medium"),true);return new Response(new Uint8Array(bytes),{headers:{"content-type":"image/webp","cache-control":"private, no-store"}});}
 if(route==="admin"){const s=await storeIdentity();const theme=await(await storefrontContentRuntime()).snapshot(request.headers);const db=storeClient().db;const [images,items,cats,groups,pages]=await Promise.all([db.select({id:mediaAssets.id}).from(mediaAssets).where(and(eq(mediaAssets.storeId,s.id),eq(mediaAssets.status,"ready"))).limit(500),db.select({id:products.id,name:products.title}).from(products).where(and(eq(products.storeId,s.id),eq(products.status,"published"))).limit(1000),db.select({id:categories.id,name:categories.name}).from(categories).where(and(eq(categories.storeId,s.id),eq(categories.status,"published"))),db.select({id:collections.id,name:collections.name}).from(collections).where(and(eq(collections.storeId,s.id),eq(collections.status,"published"))),db.select({id:contentDocuments.key,name:contentDocuments.title}).from(contentDocuments).where(and(eq(contentDocuments.storeId,s.id),eq(contentDocuments.kind,"page"),sql`${contentDocuments.publishedRevisionId} IS NOT NULL`))]);return json({...theme,choices:{images,products:items,categories:cats,collections:groups,pages}});}
 throw new AccessError("NOT_FOUND",404);
 }catch(e){return failure(e);}}
export async function POST(request:Request,{params}:{params:Promise<{section?:string[]}>}){try{const route=(await params).section?.join("/")??"";
 if(route==="upload"){const s=await storeIdentity();await(await staffRuntime()).requireStaff(request.headers,"content.publish",s.id);await(await staffRuntime()).limitOperation("cms-upload:"+s.id,10);const bytes=await body(request,10100000);const cloned=new Request(request.url,{method:"POST",headers:{"content-type":request.headers.get("content-type")??""},body:new Uint8Array(bytes)});const form=await cloned.formData();const file=form.get("file");if(!(file instanceof File))throw new AccessError("INVALID_IMAGE",400);return json(await(await catalogRuntime()).uploadEditorial(request.headers,file));}
 const input=JSON.parse((await body(request)).toString("utf8"));
 if(route==="admin")return json(await(await storefrontContentRuntime()).mutate(request.headers,input));
 if(route==="purchase")return await purchasePost(request,input);
 if(route==="cart")return await ((input as {action?:string}).action?mutateStoreCart(request,input):cartAdd(request,input));
 if(route==="consent"){const value=z.object({decision:z.enum(["accepted","rejected","withdrawn"])}).strict().parse(input);const old=cookie(request,"sf-consent");const token=old&&z.uuid().safeParse(old).success?old:randomUUID();const legal=await activeLegal("cookie_notice");if(value.decision==="accepted"&&!legal)throw new AccessError("ANALYTICS_DISABLED",409);await(await contentRuntime()).recordConsent({subjectRef:"web:"+token,purpose:"analytics",channel:"web",decision:value.decision,...(legal?{documentRevisionId:legal.id}:{}),evidenceRef:"web:"+randomUUID()});return setCookie(json({ok:true}),"sf-consent",token);}
 if(route==="events"){if((await consent(request))?.decision!=="accepted")return json({recorded:false});const v=analyticsInputSchema.parse(input);const s=await storeIdentity();await(await staffRuntime()).limitOperation("event:"+s.id+":"+cookie(request,"sf-consent"),60);if(v.productId){const [p]=await storeClient().db.select({slug:products.slug}).from(products).where(and(eq(products.storeId,s.id),eq(products.id,v.productId),eq(products.status,"published")));if(!p||!await(await publicCatalog()).product(p.slug))return json({recorded:false});}await storeClient().db.insert(storefrontEvents).values({id:v.id,storeId:s.id,event:v.event,productId:v.productId??null}).onConflictDoNothing();return json({recorded:true});}
 if(route==="customer"){const c=await customerRuntime();const v=input as Record<string,unknown>;const guest=cookie(request,"sf-guest");
  if(v.action==="guest.request")return json(await c.portal.requestGuest(v.input));
  if(v.action==="contact")return json(await c.portal.contact(v.input));
  if(v.action==="return"){const owner=await c.portal.scope(request.headers,guest);return json(await(await returnRuntime()).requestCustomerReturn(v.input,{profileIds:owner.ids,actorRef:"customer:"+owner.profile.id}));}
  if(v.action==="guest.authorize")return setCookie(json({ok:true}),"sf-guest",await c.portal.authorize(z.string().parse(v.token)),900);
  if(v.action==="profile")return json(await c.portal.profile(request.headers,v.input));
  if(v.action==="ticket")return json(await c.portal.ticket(request.headers,v.input,guest));
  if(v.action==="privacy")return json(await c.portal.privacy(request.headers,guest));
  if(v.action==="marketing"){const owner=await c.portal.scope(request.headers,guest);const decision=z.enum(["accepted","withdrawn"]).parse(v.decision);const legal=await activeLegal("marketing_notice");if(decision==="accepted"&&!legal)throw new AccessError("NOTICE_UNAVAILABLE",409);await(await contentRuntime()).recordConsent({subjectRef:"customer:"+owner.profile.id,purpose:"marketing",channel:"email",decision,...(legal?{documentRevisionId:legal.id}:{}),evidenceRef:"customer:"+randomUUID()});return json({ok:true});}
 }
 throw new AccessError("NOT_FOUND",404);
 }catch(e){return failure(e);}}

