import {and,eq} from "drizzle-orm";
import {invoiceDocuments} from "@cengiz/db";
import {customerRuntime} from "@cengiz/customers/runtime";
import {integrationEnvironment} from "@cengiz/integrations/runtime";
import {localFileStorage,type FileReference} from "@cengiz/integrations";
import {storeClient,storeIdentity} from "@/lib/storefront";
import {cookie,failure} from "@/lib/storefront-http";
import {z} from "zod";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){try{const {id}=await params;z.uuid().parse(id);const s=await storeIdentity();await(await customerRuntime()).portal.scope(request.headers,cookie(request,"sf-guest"));const [record]=await storeClient().db.select().from(invoiceDocuments).where(and(eq(invoiceDocuments.storeId,s.id),eq(invoiceDocuments.id,id)));if(!record?.fileReference)return new Response(null,{status:404});await(await customerRuntime()).portal.ownedOrder(request.headers,record.orderId,cookie(request,"sf-guest"));const bytes=await localFileStorage(integrationEnvironment().storageDirectory).read(record.fileReference as FileReference,{storeId:s.id,allowPrivate:true});return new Response(new Uint8Array(bytes),{headers:{"content-type":"application/pdf","content-disposition":'attachment; filename="fatura.pdf"',"cache-control":"private, no-store","referrer-policy":"no-referrer","x-content-type-options":"nosniff"}});}catch(e){return failure(e);}}

