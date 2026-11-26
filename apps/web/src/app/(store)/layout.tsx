import {StoreServerShell} from "@/components/storefront/server";
export const dynamic="force-dynamic";
export default function Layout({children}:{children:React.ReactNode}){return <StoreServerShell>{children}</StoreServerShell>;}

