import {settingsPage} from "@/components/settings/page-access";
import {SeoAudit} from "@/components/content/seo-audit";
export const metadata={title:"SEO kontrolü",robots:{index:false,follow:false}};
export default function Page(){return settingsPage("content.publish",async()=> <SeoAudit/>);}
