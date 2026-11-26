import {z} from "zod";
import {AccessError} from "@cengiz/auth";
import {StorefrontError} from "@cengiz/catalog/storefront";
import {CheckoutError} from "@cengiz/checkout";
import {ReturnError} from "@cengiz/checkout/returns";
import {PaymentError} from "@cengiz/checkout/payment";
import {OrderError} from "@cengiz/checkout/order";


import {serverEnvironment} from "@cengiz/config";
export const json=(data:unknown,status=200)=>new Response(JSON.stringify(data,(_,v)=>typeof v==="bigint"?v.toString():v),{status,headers:{"content-type":"application/json","cache-control":"private, no-store","referrer-policy":"no-referrer","x-content-type-options":"nosniff"}});
export function cookie(request:Request,key:string){const value=request.headers.get("cookie")?.split(";").map(c=>c.trim()).find(c=>c.startsWith(key+"="))?.slice(key.length+1);return value&&value.length<1000?value:undefined;}
export function setCookie(response:Response,key:string,value:string,maxAge?:number){response.headers.append("set-cookie",key+"="+value+"; Path=/; HttpOnly; SameSite=Lax"+(serverEnvironment().APP_ORIGIN?.startsWith("https:")?"; Secure":"")+(maxAge!==undefined?"; Max-Age="+maxAge:""));return response;}
export async function body(request:Request,limit=32000){if(request.headers.get("origin")!==serverEnvironment().APP_ORIGIN)throw new AccessError("ORIGIN_FORBIDDEN",403);const reader=request.body?.getReader();if(!reader)throw new AccessError("INVALID_INPUT",400);let size=0;const chunks:Uint8Array[]=[];for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>limit){await reader.cancel();throw new AccessError("REQUEST_TOO_LARGE",413);}chunks.push(part.value);}return Buffer.concat(chunks);}
export function failure(e:unknown){if(e instanceof AccessError||e instanceof StorefrontError||e instanceof CheckoutError||e instanceof ReturnError||e instanceof PaymentError||e instanceof OrderError)return json({error:e.code},e.status);if(e instanceof z.ZodError||e instanceof SyntaxError)return json({error:"INVALID_INPUT"},400);return json({error:"SERVICE_UNAVAILABLE"},503);}

