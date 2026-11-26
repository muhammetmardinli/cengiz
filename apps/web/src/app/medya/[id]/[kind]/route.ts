import {publicCatalog} from "@/lib/storefront";
import {failure} from "@/lib/storefront-http";
import {z} from "zod";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string;kind:string}>}){try{const p=await params;const bytes=await(await publicCatalog()).readMedia(z.uuid().parse(p.id),z.enum(["small","medium","large"]).parse(p.kind));return new Response(new Uint8Array(bytes),{headers:{"content-type":"image/webp","cache-control":"no-store","x-content-type-options":"nosniff"}});}catch(e){return failure(e);}}

