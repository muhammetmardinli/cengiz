import assert from "node:assert/strict";
import {after,test} from "node:test";
import React,{act,useState} from "react";
import {Window} from "happy-dom";
import {LocationFields} from "../src/components/storefront/location-fields";
import {MediaLibrary,MediaPicker} from "../src/components/catalog/media-library";
import {DraftProductMedia} from "../src/components/catalog/draft-product-media";
const dom=new Window({url:"http://127.0.0.1:3000/yonetim/medya"});Object.assign(globalThis,{React,window:dom,self:dom,document:dom.document,HTMLElement:dom.HTMLElement,Node:dom.Node,IS_REACT_ACT_ENVIRONMENT:true});after(()=>dom.happyDOM.close());
async function mount(child:React.ReactNode){const host=document.createElement("div");document.body.append(host);const {createRoot}=await import("react-dom/client");const root=createRoot(host);await act(async()=>root.render(child));return {host,close:async()=>{await act(async()=>root.unmount());host.remove();}};}
async function change(select:HTMLSelectElement,value:string){await act(async()=>{select.value=value;select.dispatchEvent(new dom.Event("change",{bubbles:true}) as unknown as Event);});}
test("IP-37 province select resets district, only shows children and guides stale saved addresses",async()=>{
 function Form(){const [value,setValue]=useState({province:"İstanbul",district:"Kadıköy"});return <LocationFields value={value} onChange={setValue}/>;}
 const f=await mount(<Form/>);try{const [province,district]=[...f.host.querySelectorAll("select")];assert.equal(province.options.length,82);assert.equal(province.name,"province");assert.equal(district.name,"district");assert.equal(district.value,"Kadıköy");assert.ok(![...district.options].some(o=>o.textContent==="Çankaya"));await change(province,"Ankara");assert.equal(district.value,"");assert.ok([...district.options].some(o=>o.textContent==="Çankaya"));assert.ok(![...district.options].some(o=>o.textContent==="Kadıköy"));await change(province,"");assert.ok(district.disabled);assert.ok(province.required&&district.required);}finally{await f.close();}
 const stale=await mount(<LocationFields value={{province:"Uydurma",district:"Olmayan"}} onChange={()=>{}}/>);try{assert.match(stale.host.textContent!,/yeniden seçin/);assert.equal(stale.host.querySelector("select")!.value,"");}finally{await stale.close();}
});
test("IP-37 draft upload counts images already selected from the library",async()=>{
 let changed=false;const f=await mount(<DraftProductMedia items={[]} setItems={()=>{changed=true;}} disabled={false} reservedCount={20}/>);try{const input=f.host.querySelector('input[type="file"]')!;Object.defineProperty(input,"files",{configurable:true,value:[new File(["x"],"test.webp",{type:"image/webp"})]});await act(async()=>input.dispatchEvent(new dom.Event("change",{bubbles:true}) as unknown as Event));assert.equal(changed,false);assert.match(f.host.querySelector('[role="alert"]')!.textContent!,/20/);}finally{await f.close();}
});
test("IP-37 picker uses one dialog, reuses an asset and restores page scrolling",async()=>{
 const asset={id:crypto.randomUUID(),fileName:"Kapak.webp",altText:"Kapak",width:900,height:1200,bytes:10000,contentType:"image/webp",status:"ready",focalX:50,focalY:50,createdAt:new Date().toISOString(),usage:[]};let selected="";
 globalThis.fetch=async input=>new Response(JSON.stringify(String(input).includes("?id=")?asset:{items:[asset],total:1,page:1,pageSize:24}));
 const before=document.body.style.overflow;const f=await mount(<MediaPicker onSelect={a=>{selected=a.id;}}/>);try{
  await act(async()=>f.host.querySelector("button")!.click());await act(async()=>{await new Promise(r=>setTimeout(r,300));});
  await act(async()=>(document.querySelector(".media-library-item") as HTMLButtonElement).click());assert.equal(document.querySelectorAll("dialog[open]").length,1);assert.match(document.body.textContent!,/Görsellere dön/);
  await act(async()=>[...document.querySelectorAll("button")].find(b=>b.textContent==="Bu görseli seç")!.click());assert.equal(selected,asset.id);assert.equal(document.querySelectorAll("dialog[open]").length,0);assert.equal(document.body.style.overflow,before);
 }finally{await f.close();}
});
test("IP-37 library renders grid/list, paginates filters and exposes fetch failures",async()=>{
 const requests:string[]=[];let fail=false;globalThis.fetch=async input=>{requests.push(String(input));return new Response(JSON.stringify(fail?{error:"ERROR"}:{items:[{id:crypto.randomUUID(),fileName:"Keten.webp",altText:"Keten",width:900,height:1200,bytes:10000,contentType:"image/webp",status:"ready",focalX:50,focalY:50,createdAt:new Date().toISOString(),used:true}],total:25,page:1,pageSize:24}),{status:fail?503:200});};
 const f=await mount(<MediaLibrary canWrite={false}/>);const settle=()=>act(async()=>{await new Promise(r=>setTimeout(r,300));});try{await settle();assert.match(f.host.textContent!,/25 görsel/);assert.match(f.host.textContent!,/Keten.webp/);const button=(label:string)=>[...f.host.querySelectorAll("button")].find(b=>b.textContent===label)!;await act(async()=>button("Liste").click());assert.ok(f.host.querySelector(".media-library-list"));await act(async()=>button("Sonraki").click());await settle();assert.match(requests.at(-1)!,/page=2/);await change(f.host.querySelectorAll("select")[1],"unused");await settle();assert.match(requests.at(-1)!,/usage=unused/);assert.match(requests.at(-1)!,/page=1/);fail=true;await act(async()=>button("Sonraki").click());await settle();assert.match(f.host.querySelector('[role="alert"]')!.textContent!,/alınamadı/);assert.ok(!f.host.querySelector('input[type="file"]'));}finally{await f.close();}
});
