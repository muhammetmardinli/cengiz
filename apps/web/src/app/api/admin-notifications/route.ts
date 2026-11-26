import {staffRuntime} from "@cengiz/auth/runtime";
import {serverEnvironment} from "@cengiz/config";
import {notificationFeed,changeNotification} from "@/lib/admin-notifications";
import {createNotificationHttp} from "@/lib/notification-http";
export const runtime="nodejs";
const handler=createNotificationHttp({context:async request=>(await staffRuntime()).panelContext(new Headers(request.headers)),origin:()=>serverEnvironment().APP_ORIGIN!,limit:async(key,count)=>(await staffRuntime()).limitOperation(key,count),feed:notificationFeed,change:changeNotification});
export const GET=handler.GET;
export const POST=handler.POST;
