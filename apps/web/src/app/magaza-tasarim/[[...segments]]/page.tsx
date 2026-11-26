import { notFound } from "next/navigation";
import { PreviewScreen } from "@/components/storefront-demo/screens";
import { products } from "@/components/storefront-demo/data";
const routes = new Set(["","kadin","erkek","arama","sepet","odeme","giris","kayit","dogrulama","parolami-unuttum","destek","sss","durumlar","yayin-sozlesmesi",...products.map(p=>"urun/"+p.id),...["kadin","erkek"].flatMap(d=>["tum-urunler","yeni-gelenler","triko","elbise","alt-giyim","ust-giyim","ev-giyimi"].map(c=>d+"/"+c)),...["","profil","adresler","siparisler","kuponlar","tercihler","guvenlik"].map(s=>"hesabim"+(s?"/"+s:"")),...["bekliyor","basarili","basarisiz"].map(s=>"sonuc/"+s),...["hakkimizda","gizlilik","kosullar"].map(s=>"bilgi/"+s)]);
export default async function Page({params,searchParams}:{params:Promise<{segments?:string[]}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const route=((await params).segments??[]).join("/");
 if(!routes.has(route))notFound();
 const query=new URLSearchParams();
 for(const [key,value] of Object.entries(await searchParams)) {
  for(const item of Array.isArray(value)?value:value===undefined?[]:[value]) query.append(key,item);
 }
 return <PreviewScreen route={route} query={query.toString()}/>;
}
