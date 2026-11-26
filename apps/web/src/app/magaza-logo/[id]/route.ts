import {publicLogo} from "@/lib/storefront";
import {z} from "zod";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;if(!z.uuid().safeParse(id).success)return new Response(null,{status:404});const bytes=await publicLogo(id);return bytes?new Response(new Uint8Array(bytes),{headers:{"content-type":"image/png","cache-control":"no-store"}}):new Response(null,{status:404});}

