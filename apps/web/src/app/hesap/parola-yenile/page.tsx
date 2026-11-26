import {StoreServerShell} from "@/components/storefront/server";
import {AuthForm} from "@/components/storefront/account";
export const dynamic="force-dynamic";
export const metadata={title:"Parolanızı yenileyin",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default function Page(){return <StoreServerShell><main id="sf-main"><AuthForm mode="parola-yenile"/></main></StoreServerShell>;}
