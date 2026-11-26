import assert from "node:assert/strict";
import {after,test} from "node:test";
import {randomUUID} from "node:crypto";
import React,{act} from "react";
import {Window} from "happy-dom";
import {AppRouterContext,type AppRouterInstance} from "next/dist/shared/lib/app-router-context.shared-runtime";
import {AdminNotifications} from "../src/components/admin-notifications";
import {ProductListScreen} from "../src/components/catalog/product-list";
import {productSortLink} from "../src/components/catalog/product-sort";
import type {NotificationFeed} from "../src/lib/notification-contracts";
import {listQuerySchema} from "@cengiz/catalog/contracts";
const dom=new Window({url:"http://127.0.0.1:3000/yonetim"});Object.assign(globalThis,{window:dom,self:dom,document:dom.document,HTMLElement:dom.HTMLElement,Node:dom.Node,getComputedStyle:dom.getComputedStyle.bind(dom),IS_REACT_ACT_ENVIRONMENT:true});
after(async()=>{await dom.happyDOM.close();});
test("IP-36 bell badge, scoped bulk read and visible refresh errors",async()=>{
 const {createRoot}=await import("react-dom/client");const container=document.createElement("div");document.body.append(container);const root=createRoot(container),original=globalThis.fetch;const routes:string[]=[],commands:Record<string,unknown>[]=[];
 const router:AppRouterInstance={back(){},forward(){},refresh(){},prefetch(){},push(p){routes.push(p);},replace(p){routes.push(p);},bfcacheId:"fixture"};
 let failed=false;let data:NotificationFeed={items:[{id:randomUUID(),kind:"order",priority:"info",title:"Yeni sipariş",message:"Ödeme doğrulanmadı",href:"/yonetim/siparisler",revision:1,occurredAt:new Date().toISOString(),read:false,resolved:false}],unreadCount:4,total:4,page:1,pageSize:30,lowStockThreshold:5,canSetThreshold:false};
 const visibleId=data.items[0].id;
 globalThis.fetch=(async(_input:unknown,init?:RequestInit)=>{if(init?.method==="POST"){commands.push(JSON.parse(String(init.body)));data={...data,items:[],total:3,unreadCount:3};return Response.json({ok:true});}return failed?Response.json({error:"LOAD_FAILED"},{status:500}):Response.json(data);}) as typeof fetch;
 try{
  await act(async()=>root.render(<AppRouterContext.Provider value={router}><AdminNotifications onOpen={()=>{}}/></AppRouterContext.Provider>));assert.ok(container.querySelector('[aria-label="Bildirimleri aç, 4 okunmamış"]'));
  await act(async()=>{(container.querySelector("button") as HTMLButtonElement).click();});assert.ok(document.body.textContent?.includes("Ödeme doğrulanmadı"));
  const bulk=Array.from(document.querySelectorAll("button")).find(b=>b.textContent==="Bu sayfayı okundu yap")!;await act(async()=>{(bulk as HTMLButtonElement).click();});assert.equal(commands.length,1);assert.deepEqual(commands[0].items,[{id:visibleId,revision:1}]);assert.equal((commands[0].items as unknown[]).length,1,"bulk does not mark the other pages");assert.ok(container.querySelector('[aria-label="Bildirimleri aç, 3 okunmamış"]'));
  failed=true;await act(async()=>{(Array.from(document.querySelectorAll("button")).find(b=>b.textContent==="Yenile") as HTMLButtonElement).click();});assert.ok(document.querySelector('[role="alert"]'));assert.ok(container.querySelector('[aria-label="Bildirimler yenilenemedi"]'));assert.equal(routes.length,0);
 }finally{globalThis.fetch=original;await act(async()=>root.unmount());container.remove();}
});
test("IP-36 sortable table headers preserve filters and apply both directions",async()=>{
 const {createRoot}=await import("react-dom/client");const container=document.createElement("div");document.body.append(container);const root=createRoot(container),routes:string[]=[];const router:AppRouterInstance={back(){},forward(){},refresh(){},prefetch(){},push(p){routes.push(p);},replace(){},bfcacheId:"fixture"};
 const query=listQuerySchema.parse({q:"Çizgili",page:3,size:"50"});const initial={items:[{id:randomUUID(),title:"Çizgili ürün",slug:"cizgili",status:"draft" as const,version:1,updatedAt:new Date().toISOString(),variantCount:1,sku:"IP36",minMinor:"100",maxMinor:"100",coverAssetId:null,availableTotal:"7"}],total:120,query};
 try{await act(async()=>root.render(<AppRouterContext.Provider value={router}><ProductListScreen initial={initial} canWrite={false} categories={[]} collections={[]} queryString="q=%C3%87izgili&page=3&size=50"/></AppRouterContext.Provider>));const heads=container.querySelectorAll("th button");assert.equal(heads.length,5);assert.equal(container.querySelector('th[aria-sort="descending"]')?.textContent,"Güncelleme");await act(async()=>{(heads[3] as HTMLButtonElement).click();});const url=new URL(routes[0],"http://fixture");assert.equal(url.searchParams.get("q"),"Çizgili");assert.equal(url.searchParams.get("page"),"1");assert.equal(url.searchParams.get("size"),"50");assert.equal(url.searchParams.get("sort"),"stock_desc");const reverse=productSortLink(url.search.slice(1),"stock_desc","stock");assert.equal(new URL(reverse.href,"http://fixture").searchParams.get("sort"),"stock_asc");assert.equal(reverse.direction,"descending");}finally{await act(async()=>root.unmount());container.remove();}
});
