import {eq} from "drizzle-orm";
import {createDatabaseClient,stores} from "@cengiz/db";
import {serverEnvironment} from "@cengiz/config";
import {staffRuntime} from "@cengiz/auth/runtime";
import {createStorefrontContent} from "./storefront";
let instance:Promise<ReturnType<typeof createStorefrontContent>>|undefined;
export function storefrontContentRuntime(){instance??=(async()=>{const env=serverEnvironment();const client=createDatabaseClient("development");try{const [store]=await client.db.select({id:stores.id}).from(stores).where(eq(stores.code,env.STORE_CODE!));if(!store)throw Error("STORE_NOT_CONFIGURED");return createStorefrontContent({client,storeId:store.id,staff:await staffRuntime()});}catch(e){await client.close();throw e;}})().catch(e=>{instance=undefined;throw e;});return instance;}

