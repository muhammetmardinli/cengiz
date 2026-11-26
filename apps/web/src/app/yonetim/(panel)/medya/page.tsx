import {settingsPage} from "@/components/settings/page-access";
import {MediaLibrary} from "@/components/catalog/media-library";
export const metadata={title:"Medya kütüphanesi"};
export default async function Page(){return settingsPage("products.read",async context=><><div className="admin-page-heading"><div><h1>Medya kütüphanesi</h1><p>Ürün, kategori, koleksiyon ve ana sayfa görsellerinizi tek yerden yönetin.</p></div></div><MediaLibrary canWrite={context.permissions.includes("products.write")||context.permissions.includes("content.publish")}/></>);}
