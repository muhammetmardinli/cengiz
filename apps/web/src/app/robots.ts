import {indexingAllowed} from "@/lib/seo-contracts";
import type {MetadataRoute} from "next";
import {serverEnvironment} from "@cengiz/config";
export const dynamic="force-dynamic";
export default function robots():MetadataRoute.Robots{const origin=serverEnvironment().APP_ORIGIN!;return {rules:{userAgent:"*",...(indexingAllowed(origin,serverEnvironment().STOREFRONT_INDEXING)?{allow:"/",disallow:["/yonetim","/api","/magaza-tasarim","/hesabim","/hesap","/giris","/kayit","/dogrulama","/parolami-unuttum","/siparis-takip","/sepet","/odeme","/arama"]}:{disallow:"/"})},sitemap:origin+"/sitemap.xml"};}

