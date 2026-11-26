import {randomBytes,randomUUID,createHash} from "node:crypto";
import sharp from "sharp";
import {z} from "zod";
import {and,eq} from "drizzle-orm";
import {createDatabaseClient,mediaAssets,mediaDerivatives} from "@cengiz/db";
import type {FileStorage} from "@cengiz/integrations";
export async function uploadStorefrontImage(client:ReturnType<typeof createDatabaseClient>,storage:FileStorage,storeId:string,file:File){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size<1||file.size>10000000)throw Error("INVALID_IMAGE");
 const bytes=Buffer.from(await file.arrayBuffer());const meta=await sharp(bytes,{limitInputPixels:40000000}).metadata();if(!meta.width||!meta.height||meta.width>10000||meta.height>10000||meta.format!==file.type.replace("image/","")||(meta.pages??1)>1)throw Error("INVALID_IMAGE");
 const contentType=file.type as "image/jpeg"|"image/png"|"image/webp";
 const id=randomUUID();const source={storeId,objectId:id,version:1,visibility:"public",contentType,bytes:bytes.length,checksum:createHash("sha256").update(bytes).digest("hex")};
 await client.db.insert(mediaAssets).values({id,storeId,source,contentType:file.type,bytes:file.size,width:meta.autoOrient?.width??meta.width,height:meta.autoOrient?.height??meta.height,fileName:file.name.replace(/[\\/\u0000-\u001f]/g,"_").slice(0,250),status:"processing"});
 try {
  await storage.put({storeId,objectId:id,version:1,visibility:"public",contentType,bytes});
  const derivatives:(typeof mediaDerivatives.$inferInsert)[]=[];for(const [kind,width,version]of [["small",360,2],["medium",720,3],["large",1440,4]] as const){const output=await sharp(bytes).rotate().resize({width,withoutEnlargement:true}).webp({quality:82}).toBuffer({resolveWithObject:true});const reference=await storage.put({storeId,objectId:id,version,visibility:"public",contentType:"image/webp",bytes:output.data});derivatives.push({storeId,assetId:id,kind,reference,width:output.info.width,height:output.info.height});}
  await client.db.transaction(async tx=>{await tx.insert(mediaDerivatives).values(derivatives);await tx.update(mediaAssets).set({status:"ready",updatedAt:new Date()}).where(and(eq(mediaAssets.storeId,storeId),eq(mediaAssets.id,id)));});return {id};
 } catch(error) {await client.db.update(mediaAssets).set({status:"error",errorCode:"PROCESSING_FAILED",updatedAt:new Date()}).where(and(eq(mediaAssets.storeId,storeId),eq(mediaAssets.id,id)));throw error;}
}
export const opaqueToken=()=>randomBytes(32).toString("base64url");
export const uuid=z.uuid();

