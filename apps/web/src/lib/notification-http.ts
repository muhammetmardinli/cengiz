import {z} from "zod";
import {notificationCommand,notificationQuery,NotificationError} from "./admin-notifications";
import type {AdminContext} from "./admin-model";
import type {NotificationFeed} from "./notification-contracts";
type Dependencies={context:(request:Request)=>Promise<AdminContext>;origin:()=>string;limit:(key:string,count:number)=>Promise<unknown>;feed:(actor:AdminContext,query:unknown)=>Promise<NotificationFeed>;change:(actor:AdminContext,input:unknown)=>Promise<unknown>};
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"cache-control":"private, no-store"}});
function failure(error:unknown){if(error instanceof z.ZodError)return json({error:"INVALID_INPUT"},400);if(error instanceof NotificationError)return json({error:error.code},error.status);const auth=error as {status?:number;code?:string};return json({error:[401,403,429].includes(auth?.status??0)?auth.code??"UNAUTHORIZED":"OPERATION_FAILED"},[401,403,429].includes(auth?.status??0)?auth.status:500);}
export function createNotificationHttp(deps:Dependencies){return {
 GET:async(request:Request)=>{try{const actor=await deps.context(request);await deps.limit(`notification-feed:${actor.storeId}:${actor.email}`,120);return json(await deps.feed(actor,notificationQuery.parse(Object.fromEntries(new URL(request.url).searchParams))));}catch(error){return failure(error);}},
 POST:async(request:Request)=>{try{
  const actor=await deps.context(request);if(request.headers.get("origin")!==deps.origin())throw new NotificationError("INVALID_ORIGIN",403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))throw new NotificationError("INVALID_INPUT",400);
  const reader=request.body?.getReader();if(!reader)throw new NotificationError("INVALID_INPUT",400);const chunks:Uint8Array[]=[];let size=0;
  for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>12000){await reader.cancel();throw new NotificationError("REQUEST_TOO_LARGE",413);}chunks.push(part.value);}
  let input:unknown;try{input=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw new NotificationError("INVALID_INPUT",400);}
  const command=notificationCommand.parse(input);await deps.limit(`notification-${command.action}:${actor.storeId}:${actor.email}`,command.action==="threshold"?10:120);await deps.change(actor,command);return json({ok:true});
 }catch(error){return failure(error);}},
};}
