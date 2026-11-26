import assert from "node:assert/strict";
import {after,test} from "node:test";
import React,{act} from "react";
import {Window} from "happy-dom";
import {AppRouterContext,type AppRouterInstance} from "next/dist/shared/lib/app-router-context.shared-runtime";
import {PathnameContext,SearchParamsContext} from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import {StoreShell,ProductPanel,CatalogResults} from "../src/components/storefront/client";
import {AuthForm} from "../src/components/storefront/account";
import {GalleryPhoto} from "../src/components/storefront/gallery-photo";
import type {PublicProduct} from "@cengiz/catalog/storefront-contracts";
const dom=new Window({url:"http://127.0.0.1:3000/urun/urun"});
Object.assign(globalThis,{React,window:dom,self:dom,document:dom.document,HTMLElement:dom.HTMLElement,Node:dom.Node,FormData:dom.FormData,IS_REACT_ACT_ENVIRONMENT:true,IntersectionObserver:class{observe(){}disconnect(){}}});
after(async()=>{await dom.happyDOM.close();});
const p:PublicProduct={id:crypto.randomUUID(),title:"Gerçek ürün",slug:"urun",description:"Açıklama",brand:"Marka",seoTitle:"",seoDescription:"",updatedAt:new Date().toISOString(),firstPublishedAt:null,options:[{name:"Beden",values:["S","M"]},{name:"Renk",values:["Ekru"]}],clothing:{departments:["kadin"],fabric:"Pamuk",fit:"Rahat",care:"30 derece",sizeGuide:"S: 90 cm"},image:{id:crypto.randomUUID(),alt:"Ekru",variantId:null,width:720,height:960},images:[],priceMinor:"12345",maxMinor:"12345",available:true,variants:[{id:crypto.randomUUID(),sku:"S",values:["S","Ekru"],priceMinor:"12345",compareAtMinor:null,available:3},{id:crypto.randomUUID(),sku:"M",values:["M","Ekru"],priceMinor:"12345",compareAtMinor:null,available:0}]};p.images=[p.image];
const click=async(e:Element|null)=>{assert.ok(e);await act(async()=>{(e as HTMLElement).click();});};
async function fixture(child:React.ReactNode){const host=document.createElement("div");document.body.append(host);const {createRoot}=await import("react-dom/client");const root=createRoot(host);const pushes:string[]=[];const router:AppRouterInstance={back(){},forward(){},refresh(){},prefetch(){},push(p){pushes.push(p);},replace(p){pushes.push(p);},bfcacheId:"live"};await act(async()=>root.render(<AppRouterContext.Provider value={router}><PathnameContext.Provider value="/kadin/tum-urunler"><SearchParamsContext.Provider value={new URLSearchParams()}><StoreShell name="Mağaza" logoId={null} contact={{email:"",phone:""}} announcement="" tagline="" motion={false} whatsapp="" categories={[]} links={[]}>{child}</StoreShell></SearchParamsContext.Provider></PathnameContext.Provider></AppRouterContext.Provider>));return {host,pushes,close:async()=>{await act(async()=>root.unmount());host.remove();}};}
test("live product requires a size and sends only selected variant, quantity and server cart version",async()=>{
 const calls:{path:string;body:Record<string,unknown>|null}[]=[];globalThis.fetch=async(input,init)=>{const path=String(input),body=init?.body?JSON.parse(String(init.body)):null;calls.push({path,body});const data=path.endsWith("consent")?{decision:null,available:false}:body?{version:8,count:1,subtotalMinor:"12345",items:[{variantId:p.variants[0].id,title:p.title,slug:p.slug,quantity:1,values:["S","Ekru"],priceMinor:"12345",imageId:null,active:true}]}:{version:7,count:0,subtotalMinor:"0",items:[]};return new Response(JSON.stringify(data),{status:200});};
 const f=await fixture(<ProductPanel product={p}/>);try{assert.equal(f.host.querySelector('button[aria-label="S"]')?.getAttribute("aria-pressed"),"false");await click(f.host.querySelector(".sf-add-button"));assert.match(f.host.textContent!,/bedeninizi seçin/);assert.equal(calls.filter(c=>c.body?.variantId).length,0);assert.equal((f.host.querySelector('button[aria-label="M, tükendi"]') as HTMLButtonElement).disabled,true);await click(f.host.querySelector('button[aria-label="S"]'));await click(f.host.querySelector(".sf-add-button"));const add=calls.find(c=>c.body?.variantId);assert.deepEqual(add?.body,{variantId:p.variants[0].id,quantity:1,version:7});assert.match(f.host.querySelector("dialog")!.textContent!,/123,45/);}finally{await f.close();}
});
test("live catalogue converts displayed TL price to exact URL minor units and keeps size filter",async()=>{
 globalThis.fetch=async()=>new Response(JSON.stringify({version:0,count:0,subtotalMinor:"0",items:[],decision:null,available:false}));const f=await fixture(<CatalogResults initial={{items:[],total:0,page:1,hasMore:false,facets:{sizes:["S"],colors:["Ekru"]}}} query="department=kadin"/>);try{const form=f.host.querySelector(".sf-filter-sidebar form")!;const input=form.querySelector('input[name="min"]') as HTMLInputElement;input.value="1250,50";(form.querySelector('input[name="size"]') as HTMLInputElement).checked=true;await act(async()=>form.dispatchEvent(new dom.Event("submit",{bubbles:true,cancelable:true}) as unknown as Event));assert.ok(f.pushes.some(x=>x.includes("min=125050")&&x.includes("size=S")));}finally{await f.close();}
});
test("sign-in network rejection remains on form with an accessible error",async()=>{
 globalThis.fetch=async(input,init)=>new Response(JSON.stringify(init?.method==="POST"?{error:"AUTHENTICATION_FAILED"}:String(input).endsWith("consent")?{decision:null,available:false}:{version:0,count:0,subtotalMinor:"0",items:[]}),{status:init?.method==="POST"?401:200});const f=await fixture(<AuthForm mode="giris"/>);try{const form=f.host.querySelector(".sf-auth-content form");assert.ok(form);await act(async()=>form.dispatchEvent(new dom.Event("submit",{bubbles:true,cancelable:true}) as unknown as Event));assert.match(f.host.textContent!,/E-posta veya parola doğrulanamadı/);assert.deepEqual(f.pushes,[]);assert.equal(f.host.querySelector('button[data-provider="google"]'),null);}finally{await f.close();}
});

test("mini cart distinguishes pending, failure and empty states and retries without closing",async()=>{
 let resolveCart:(r:Response)=>void=()=>{};
 globalThis.fetch=async(input)=>String(input).endsWith("consent")?new Response(JSON.stringify({decision:null,available:false})):new Promise<Response>(r=>{resolveCart=r;});
 const f=await fixture(<p>Mağaza</p>);
 try{
  const trigger=f.host.querySelector<HTMLButtonElement>('.sf-bag-button')!;
  trigger.focus();await click(trigger);
  assert.equal(trigger.getAttribute('aria-expanded'),'true');
  assert.match(f.host.querySelector('dialog')!.textContent!,/güncelleniyor/);
  assert.doesNotMatch(f.host.querySelector('dialog')!.textContent!,/henüz boş/);
  await act(async()=>resolveCart(new Response(JSON.stringify({error:'SERVICE_UNAVAILABLE'}),{status:503})));
  assert.match(f.host.querySelector('dialog')!.textContent!,/Tekrar dene/);
  assert.doesNotMatch(f.host.querySelector('dialog')!.textContent!,/henüz boş/);
  await click([...f.host.querySelectorAll('dialog button')].find(b=>b.textContent==='Tekrar dene')!);
  await act(async()=>resolveCart(new Response(JSON.stringify({version:0,count:0,items:[],subtotalMinor:'0'}))));
  assert.match(f.host.querySelector('dialog')!.textContent!,/henüz boş/);
  await click(f.host.querySelector('dialog [aria-label="Kapat"]'));
  assert.ok(f.host.querySelector('dialog.is-closing'));
  await act(async()=>{await new Promise(r=>setTimeout(r,210));});
  assert.equal(f.host.querySelector('dialog'),null);
  assert.equal(document.activeElement,trigger);
  assert.equal(document.body.style.overflow,'');
 }finally{await f.close();}
});

test("product gallery retains the loaded photo through failure and only reveals a loaded replacement",async()=>{
 const host=document.createElement('div');document.body.append(host);
 const {createRoot}=await import('react-dom/client');const root=createRoot(host);
 const first={...p.image,id:'first',alt:'Birinci'},second={...p.image,id:'second',alt:'İkinci'},third={...p.image,id:'third',alt:'Üçüncü'};
 try{
  await act(async()=>root.render(<GalleryPhoto image={first} title="Ürün"/>));
  await act(async()=>root.render(<GalleryPhoto image={second} title="Ürün"/>));
  assert.equal(host.querySelector('.sf-gallery-current img')?.getAttribute('alt'),'Birinci');
  await act(async()=>host.querySelector('.sf-gallery-incoming img')!.dispatchEvent(new dom.Event('error') as unknown as Event));
  assert.match(host.textContent!,/yüklenemedi/);
  assert.equal(host.querySelector('.sf-gallery-current img')?.getAttribute('alt'),'Birinci');
  await act(async()=>root.render(<GalleryPhoto image={third} title="Ürün"/>));
  await act(async()=>host.querySelector('.sf-gallery-incoming img')!.dispatchEvent(new dom.Event('load') as unknown as Event));
  assert.equal(host.querySelector('.sf-gallery-current img')?.getAttribute('alt'),'Üçüncü');
  assert.equal(host.querySelector('[aria-busy]')?.getAttribute('aria-busy'),'false');
 }finally{await act(async()=>root.unmount());host.remove();}
});
