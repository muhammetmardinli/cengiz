import StorePage from "@/components/storefront/page";
import {StoreServerShell} from "@/components/storefront/server";
export {generateMetadata} from "@/components/storefront/page";
export const dynamic="force-dynamic";
export default function HomePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return <StoreServerShell><StorePage params={Promise.resolve({path:[]})} searchParams={searchParams}/></StoreServerShell>;}
