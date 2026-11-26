import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { createDatabaseClient, adminNotifications, adminNotificationReads, adminNotificationSettings, stores, auditEvents } from "@cengiz/db";
import type { AdminContext } from "./admin-model";
import type { NotificationFeed } from "./notification-contracts";

type Target="development"|"test";
export const notificationQuery=z.object({tab:z.enum(["unread","all"]).default("unread"),kind:z.enum(["all","order","payment","cancellation","support","return","refund","privacy","stock","delivery"]).default("all"),priority:z.enum(["all","info","attention","critical"]).default("all"),page:z.coerce.number().int().min(1).max(100000).default(1)}).strict();
const ref=z.object({id:z.uuid(),revision:z.number().int().positive()}).strict();
export const notificationCommand=z.discriminatedUnion("action",[
 z.object({action:z.literal("read"),items:z.array(ref).min(1).max(30),read:z.boolean()}).strict(),
 z.object({action:z.literal("threshold"),value:z.number().int().min(0).max(1_000_000_000)}).strict(),
]);
export class NotificationError extends Error{constructor(public code:string,public status:number){super(code);}}
export async function notificationFeed(context:AdminContext,input:unknown={},target:Target="development"):Promise<NotificationFeed>{
 const q=notificationQuery.parse(input),client=createDatabaseClient(target),permissions=context.permissions;
 try{
  const permitted=permissions.length?sql`n.required_permission IN (${sql.join(permissions.map(p=>sql`${p}`),sql`,` )})`:sql`false`;
  const result=await client.db.execute(sql`
   WITH visible AS MATERIALIZED(
    SELECT n.*,n.resolved_at IS NULL AND (r.read_at IS NULL OR r.read_at<n.updated_at) is_unread FROM admin_notifications n
    LEFT JOIN admin_notification_reads r ON r.store_id=n.store_id AND r.source_id=n.id AND r.source_kind='notification' AND r.staff_email=${context.email}
    WHERE n.store_id=${context.storeId} AND ${permitted}
   ),filtered AS MATERIALIZED(SELECT * FROM visible WHERE (${q.tab}='all' OR is_unread) AND (${q.kind}='all' OR kind=${q.kind}) AND (${q.priority}='all' OR priority=${q.priority})),
   page_items AS(SELECT id,kind,priority,title,message,href,revision,occurred_at "occurredAt",NOT is_unread read,resolved_at IS NOT NULL resolved FROM filtered ORDER BY occurred_at DESC,id DESC LIMIT 30 OFFSET ${(q.page-1)*30})
   SELECT (SELECT count(*)::int FROM filtered) total,(SELECT count(*)::int FROM visible WHERE is_unread) "unreadCount",
    (SELECT coalesce(jsonb_agg(to_jsonb(page_items) ORDER BY "occurredAt" DESC,id DESC),'[]'::jsonb) FROM page_items) items,
    coalesce((SELECT low_stock_threshold FROM admin_notification_settings WHERE store_id=${context.storeId}),5) "lowStockThreshold"
  `);
  return {...result.rows[0] as Omit<NotificationFeed,"page"|"pageSize"|"canSetThreshold">,page:q.page,pageSize:30,canSetThreshold:permissions.includes("stock.adjust")};
 }finally{await client.close();}
}
export async function changeNotification(context:AdminContext,input:unknown,target:Target="development"){
 const command=notificationCommand.parse(input),client=createDatabaseClient(target);
 try{await client.db.transaction(async tx=>{
  if(command.action==="threshold"){
   if(!context.permissions.includes("stock.adjust"))throw new NotificationError("FORBIDDEN",403);
   await tx.select({id:stores.id}).from(stores).where(eq(stores.id,context.storeId)).for("update");
   await tx.insert(adminNotificationSettings).values({storeId:context.storeId,lowStockThreshold:command.value}).onConflictDoUpdate({target:adminNotificationSettings.storeId,set:{lowStockThreshold:command.value}});
   await tx.execute(sql`SELECT admin_refresh_stock(${context.storeId}::uuid)`);
   await tx.insert(auditEvents).values({storeId:context.storeId,actorKind:"staff",actorRef:context.email.slice(0,128),action:"notifications.threshold",entityKind:"store",entityRef:context.storeId,summary:{threshold:String(command.value)}});
   return;
  }
  for(const item of [...command.items].sort((a,b)=>a.id.localeCompare(b.id))){
   const [event]=context.permissions.length?await tx.select().from(adminNotifications).where(and(eq(adminNotifications.storeId,context.storeId),eq(adminNotifications.id,item.id),inArray(adminNotifications.requiredPermission,context.permissions))).for("update"):[];
   if(!event)throw new NotificationError("NOTIFICATION_NOT_FOUND",404);
   if(event.revision!==item.revision)throw new NotificationError("NOTIFICATION_CHANGED",409);
   const readAt=command.read?sql`clock_timestamp()`:sql`'-infinity'::timestamptz`;
   await tx.insert(adminNotificationReads).values({storeId:context.storeId,staffEmail:context.email,sourceKind:"notification",sourceId:item.id,readAt}).onConflictDoUpdate({target:[adminNotificationReads.storeId,adminNotificationReads.staffEmail,adminNotificationReads.sourceKind,adminNotificationReads.sourceId],set:{readAt}});
  }
 });}finally{await client.close();}
}
