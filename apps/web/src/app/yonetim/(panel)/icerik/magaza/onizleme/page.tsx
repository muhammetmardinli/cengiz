import {headers} from "next/headers";
import {storefrontContentRuntime} from "@cengiz/content/storefront-runtime";
import {settingsPage} from "@/components/settings/page-access";
import {StoreServerShell,HomeView} from "@/components/storefront/server";
export const metadata={title:"Mağaza taslağı önizleme",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{bolum?:string}>}){const q=await searchParams;return settingsPage("content.publish",async()=>{const {document}=await(await storefrontContentRuntime()).snapshot(new Headers(await headers()));return <><p role="status">Kaydedilen taslak önizleniyor. Henüz müşterilere yayımlanmadı.</p><StoreServerShell document={document} preview><HomeView document={document} preview department={q.bolum==="erkek"?"erkek":"kadin"}/></StoreServerShell></>;});}
