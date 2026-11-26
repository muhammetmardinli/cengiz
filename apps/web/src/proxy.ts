import {NextResponse,type NextRequest} from "next/server";
import {catalogRuntime} from "@cengiz/catalog/runtime";
import {pagePolicy} from "./lib/page-security";
export async function proxy(request:NextRequest){const parts=request.nextUrl.pathname.split("/").filter(Boolean);let href:string|null=null;
 const nonce=Buffer.from(crypto.randomUUID()).toString("base64");const policy=pagePolicy(nonce,{development:process.env.NODE_ENV==="development",https:request.nextUrl.protocol==="https:"});const headers=new Headers(request.headers);headers.set("x-nonce",nonce);headers.set("Content-Security-Policy",policy);
 const lookup=parts[0]==="urun"&&parts.length===2||["kadin","erkek"].includes(parts[0])&&parts.length>1&&!["tum-urunler","yeni-gelenler"].includes(parts[1])||parts[0]==="koleksiyon"&&parts.length===2;
 if(lookup){const catalog=(await catalogRuntime()).storefront;
 if(parts[0]==="urun"&&parts.length===2){const r=await catalog.product(parts[1]);if(r?.redirect)href="/urun/"+r.product.slug;}
 if((parts[0]==="kadin"||parts[0]==="erkek")&&parts.length>1&&!["tum-urunler","yeni-gelenler"].includes(parts[1])){const r=await catalog.categoryPath(parts.slice(1).join("/"),parts[0]);if(r?.redirect)href="/"+parts[0]+"/"+r.category.path;}
 if(parts[0]==="koleksiyon"&&parts.length===2){const r=await catalog.collection(parts[1]);if(r?.redirect)href="/koleksiyon/"+r.slug;}
 }
 const response=href?NextResponse.redirect(new URL(href+request.nextUrl.search,request.url),301):NextResponse.next({request:{headers}});response.headers.set("Content-Security-Policy",policy);response.headers.set("Cache-Control","private, no-store");return response;}
export const config={matcher:["/((?!api/|_next/|medya/|magaza-logo/|storefront-demo/|favicon.ico|robots.txt|sitemap.xml).*)"]};

