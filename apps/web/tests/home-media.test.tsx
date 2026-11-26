import assert from "node:assert/strict";
import {after,test} from "node:test";
import React,{act} from "react";
import {Window} from "happy-dom";
import {HomeSlideshow,HeroMedia} from "../src/components/storefront/home-media";
import {MotionProvider} from "../src/components/storefront/motion";
import {emptyStorefront,storefrontDocumentSchema} from "@cengiz/content/storefront-contracts";
const dom=new Window({url:"http://127.0.0.1:3000/"});Object.assign(globalThis,{React,window:dom,self:dom,document:dom.document,HTMLElement:dom.HTMLElement,Node:dom.Node,Event:dom.Event,IS_REACT_ACT_ENVIRONMENT:true});after(()=>dom.happyDOM.close());
Object.defineProperty(dom.HTMLImageElement.prototype,"complete",{configurable:true,get:()=>false});
test("gallery wraps in both directions and manual navigation pauses rotation",async()=>{
 const host=document.createElement("div");document.body.append(host);const {createRoot}=await import("react-dom/client");const root=createRoot(host);
 try{await act(async()=>root.render(<MotionProvider paused toggle={()=>{}}><HomeSlideshow slides={[{src:"/a.webp",alt:"A"},{src:"/b.webp",alt:"B"}]}/></MotionProvider>));assert.equal(host.querySelector('.is-active img')?.getAttribute('alt'),'A');
 await act(async()=>host.querySelector<HTMLButtonElement>('[aria-label="Önceki görsel"]')!.click());
 assert.equal(host.querySelector('.is-active img')?.getAttribute('alt'),'A', 'keep the current photo while the next one loads');
 for(const img of host.querySelectorAll('img'))await act(async()=>img.dispatchEvent(new dom.Event('load') as unknown as Event));
 assert.equal(host.querySelector('.is-active img')?.getAttribute('alt'),'B');assert.ok(host.querySelector('[aria-label="Slaytları başlat"]'));await act(async()=>host.querySelector<HTMLButtonElement>('[aria-label="Sonraki görsel"]')!.click());assert.equal(host.querySelector('.is-active img')?.getAttribute('alt'),'A');assert.equal(host.querySelectorAll('.sf-home-slide[aria-hidden="true"]').length,1);
 }finally{await act(async()=>root.unmount());host.remove();}
});
test("video is optional and poster stays present before playback",async()=>{
 const {renderToStaticMarkup}=await import("react-dom/server");assert.ok(!renderToStaticMarkup(<HeroMedia><span>Kapak</span></HeroMedia>).includes('<video'));const html=renderToStaticMarkup(<HeroMedia src="/storefront-video/test.mp4"><span>Kapak</span></HeroMedia>);assert.match(html,/Kapak/);assert.match(html,/preload="none"/);assert.match(html,/muted/);
});
test("media settings preserve old documents and bound timing, gallery count and local video paths",()=>{
 assert.ok(storefrontDocumentSchema.safeParse(emptyStorefront()).success);const homeMedia={heroVideo:"/storefront-video/tanitim.mp4",galleryIds:[crypto.randomUUID()],intervalSeconds:6};assert.ok(storefrontDocumentSchema.safeParse({...emptyStorefront(),homeMedia}).success);
 for(const patch of [{intervalSeconds:1},{galleryIds:Array.from({length:7},()=>crypto.randomUUID())},{heroVideo:"https://example.com/test.mp4"},{heroVideo:"/storefront-video/../secret.mp4"}])assert.equal(storefrontDocumentSchema.safeParse({...emptyStorefront(),homeMedia:{...homeMedia,...patch}}).success,false);
});
