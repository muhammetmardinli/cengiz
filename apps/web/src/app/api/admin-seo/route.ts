import {staffRuntime} from "@cengiz/auth/runtime";
import {storeClient,storeIdentity} from "@/lib/storefront";
import {seoAudit} from "@/lib/seo-audit";
import {json,failure} from "@/lib/storefront-http";
export const dynamic="force-dynamic";
export async function GET(request:Request){try{const s=await storeIdentity(),staff=await staffRuntime();const actor=await staff.requireStaff(request.headers,"content.publish",s.id);await staff.limitOperation("seo-audit:"+s.id+":"+actor.userId,20);return json({...await seoAudit(storeClient().db,s.id),indexingEnabled:s.indexingEnabled});}catch(e){return failure(e);}}
