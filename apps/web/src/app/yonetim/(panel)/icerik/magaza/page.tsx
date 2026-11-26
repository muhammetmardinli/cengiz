import {headers} from "next/headers";
import {storefrontContentRuntime} from "@cengiz/content/storefront-runtime";
import {settingsPage} from "@/components/settings/page-access";
import {StorefrontEditor} from "@/components/content/storefront-editor";
export const metadata={title:"Mağaza tasarımı"};
export default async function Page(){return settingsPage("content.publish",async()=> <StorefrontEditor initial={await(await storefrontContentRuntime()).snapshot(new Headers(await headers()))}/>);}
