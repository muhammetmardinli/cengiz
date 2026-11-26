import assert from "node:assert/strict";
import { after, test } from "node:test";
import React, { act } from "react";
import { Window } from "happy-dom";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { PreviewProvider } from "../src/components/storefront-demo/shell";
import { ProductScreen, ListingScreen, HomeScreen } from "../src/components/storefront-demo/catalog-screens";
import { CartScreen, CheckoutScreen } from "../src/components/storefront-demo/purchase-screens";
import { AuthScreen } from "../src/components/storefront-demo/account-screens";
import { cartCount, cartReducer, cartTotal, emptyFilters, filterProducts, products } from "../src/components/storefront-demo/data";
const dom = new Window({ url: "http://127.0.0.1:3000/magaza-tasarim" });
Object.assign(globalThis, { window:dom, self:dom, document:dom.document, HTMLElement:dom.HTMLElement, Node:dom.Node, FormData:dom.FormData, getComputedStyle:dom.getComputedStyle.bind(dom), IS_REACT_ACT_ENVIRONMENT:true, IntersectionObserver:class { observe(){} disconnect(){} unobserve(){} } });
Object.defineProperty(dom.HTMLElement.prototype,"scrollIntoView",{value(){},configurable:true});
after(async()=>{await dom.happyDOM.close();});
const click = async (element: Element | null) => { assert.ok(element); await act(async()=>{(element as HTMLElement).click();}); };
const button = (node:Element, text:string) => [...node.querySelectorAll("button")].find(b=>b.textContent?.trim()===text)??null;
async function fixture(initial:React.ReactNode, initialPath="/magaza-tasarim", params="") {
 const container=document.createElement("div");document.body.append(container);const {createRoot}=await import("react-dom/client");const root=createRoot(container);const pushes:string[]=[];
 const router:AppRouterInstance={back(){},forward(){},refresh(){},prefetch(){},push(p){pushes.push(p);},replace(p){pushes.push(p);},bfcacheId:"preview-test"};
 const render=async(child:React.ReactNode,path=initialPath,query=params)=>{await act(async()=>root.render(<AppRouterContext.Provider value={router}><PathnameContext.Provider value={path}><SearchParamsContext.Provider value={new URLSearchParams(query)}><PreviewProvider>{child}</PreviewProvider></SearchParamsContext.Provider></PathnameContext.Provider></AppRouterContext.Provider>));};
 await render(initial);
 return {container,pushes,render,async close(){await act(async()=>root.unmount());container.remove();}};
}

test("preview cart rejects unavailable sizes and invalid quantities, totals use exact minor units",()=>{
 const p=products[0];let lines=cartReducer([],{type:"add",productId:p.id,size:"XL"});assert.equal(lines.length,0);
 lines=cartReducer(lines,{type:"add",productId:p.id,size:"M"});lines=cartReducer(lines,{type:"add",productId:p.id,size:"M"});
 assert.equal(lines.length,1);assert.equal(cartCount(lines),2);assert.equal(cartTotal(lines),259980);
 for(const quantity of [-1,1.5,6,Number.NaN])assert.deepEqual(cartReducer(lines,{type:"quantity",productId:p.id,size:"M",quantity}),lines);
 assert.deepEqual(cartReducer(lines,{type:"add",productId:"real-product-not-in-preview",size:"M"}),lines);
 assert.deepEqual(cartReducer(lines,{type:"quantity",productId:p.id,size:"M",quantity:0}),[]);
 const filtered=filterProducts(products,{...emptyFilters,sizes:["XL"],colors:["Ekru"]});assert.equal(filtered.length,0);
});

test("selecting a size is required; the chosen line survives page and department changes",async()=>{
 const f=await fixture(<ProductScreen product={products[0]}/>);
 try {
  assert.equal(f.container.querySelectorAll("h1").length,1);
  assert.equal(f.container.querySelector('.sf-size-options [aria-pressed="true"]'),null);
  await click(f.container.querySelector(".sf-add-button"));assert.match(f.container.querySelector("#sf-size-error")!.textContent!,/bedeninizi seçin/);assert.equal(f.container.querySelector("dialog"),null);
  assert.ok((f.container.querySelector('button[aria-label="XL, tükendi"]') as HTMLButtonElement).disabled);
  await click(f.container.querySelector('.sf-size-options button[aria-label="M beden"]'));
  const add=f.container.querySelector(".sf-add-button") as HTMLButtonElement;add.focus();await click(add);
  assert.ok((f.container.querySelector("dialog") as HTMLDialogElement).open);assert.match(f.container.querySelector(".sf-mini-line")!.textContent!,/Beden M/);
  await click(f.container.querySelector('dialog button[aria-label="Kapat"]'));
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,210));});
  assert.equal(f.container.querySelector("dialog"),null);assert.equal(document.activeElement,add);
  await f.render(<CartScreen/>,"/magaza-tasarim/sepet");assert.match(f.container.querySelector(".sf-page-heading")!.textContent!,/1 ürün/);
  await click(f.container.querySelector('button[aria-label$="adedi artır"]'));assert.match(f.container.querySelector(".sf-order-summary")!.textContent!,/2.599,80/);
  await f.render(<HomeScreen department="erkek"/>,"/magaza-tasarim/erkek");assert.ok(f.container.querySelector('button[aria-label="Sepetim, 2 ürün"]'));
  await click(f.container.querySelector('button[aria-label="Menüyü aç"]'));await click(button(f.container.querySelector("dialog")!,"Giyim"));
  assert.equal(f.container.querySelector('dialog a[href$="/erkek/elbise"]'),null);assert.ok(f.container.querySelector('dialog a[href$="/erkek/triko"]'));
 } finally {await f.close();}
});

test("filter drawer discards uncommitted edits; applying filters creates shareable URL state",async()=>{
 const f=await fixture(<ListingScreen route="kadin/tum-urunler"/>,"/magaza-tasarim/kadin/tum-urunler");
 try {
  await click(f.container.querySelector(".sf-mobile-filter"));await click(button(f.container.querySelector("dialog")!,"M"));
  await click(f.container.querySelector('dialog button[aria-label="Kapat"]'));assert.equal(f.pushes.length,0);
  await click(f.container.querySelector(".sf-mobile-filter"));assert.equal(button(f.container.querySelector("dialog")!,"M")!.getAttribute("aria-pressed"),"false");
  await click(button(f.container.querySelector("dialog")!,"M"));await click(f.container.querySelector(".sf-filter-actions .sf-button"));assert.match(f.pushes[0],/beden=M/);
  await f.render(<ListingScreen route="kadin/tum-urunler" query="beden=XL&renk=Ekru"/>,"/magaza-tasarim/kadin/tum-urunler","beden=XL&renk=Ekru");assert.equal(f.container.querySelectorAll(".sf-product-card").length,0);assert.match(f.container.querySelector(".sf-empty")!.textContent!,/filtreleri azaltarak/);
 } finally {await f.close();}
});

test("guest checkout preserves address fields between steps and never sends checkout or payment requests",async()=>{
 const f=await fixture(<CheckoutScreen/>,"/magaza-tasarim/odeme");const originalFetch=globalThis.fetch;let calls=0;globalThis.fetch=(async()=>{calls++;throw Error("Preview must not call commerce");}) as typeof fetch;
 try {
  await click(button(f.container,"Ödeme tasarımını örnek ürünle incele"));
  const form=f.container.querySelector(".sf-checkout-form") as HTMLFormElement;
  for(const [name,value] of [["email","ornek@example.com"],["given-name","Örnek"],["family-name","Müşteri"],["tel","05555555555"],["street-address","Örnek mahalle, örnek sokak 1"]]){const el=form.querySelector('[name="'+name+'"]') as HTMLInputElement;el.value=value;}
  await act(async()=>{const city=form.querySelector('[name="address-level1"]') as HTMLSelectElement;city.value="İstanbul";city.dispatchEvent(new dom.Event("change",{bubbles:true}) as unknown as Event);});
  await act(async()=>{const district=form.querySelector('[name="address-level2"]') as HTMLSelectElement;district.value="Kadıköy";district.dispatchEvent(new dom.Event("change",{bubbles:true}) as unknown as Event);});
  assert.ok(form.checkValidity());await act(async()=>{form.dispatchEvent(new dom.Event("submit",{bubbles:true,cancelable:true}) as unknown as Event);});
  assert.match(f.container.querySelector("h1")!.textContent!,/gözden geçir/);assert.equal(f.container.querySelectorAll('input[type="password"]').length,0);
  const review=f.container.querySelector(".sf-payment-review form") as HTMLFormElement;assert.equal((review.querySelector('input[type="checkbox"]:not([required])') as HTMLInputElement).checked,false);
  await click(review.querySelector('input[required]'));await act(async()=>{review.dispatchEvent(new dom.Event("submit",{bubbles:true,cancelable:true}) as unknown as Event);});
  assert.ok(f.container.querySelector(".sf-provider-preview"));assert.equal(calls,0);
  await click(button(f.container,"Düzenle"));assert.equal((f.container.querySelector('[name="street-address"]') as HTMLTextAreaElement).value,"Örnek mahalle, örnek sokak 1");
 } finally {globalThis.fetch=originalFetch;await f.close();}
});

test("registration remains minimal and does not create an account or send mail",async()=>{
 const f=await fixture(<AuthScreen mode="kayit"/>,"/magaza-tasarim/kayit");const originalFetch=globalThis.fetch;let calls=0;globalThis.fetch=(async()=>{calls++;throw Error("No writes in design preview");}) as typeof fetch;
 try {
  const form=f.container.querySelector(".sf-auth-content form") as HTMLFormElement;
  assert.equal(form.querySelector('input[type="date"]'),null);assert.equal(form.querySelector('input[type="tel"]'),null);assert.equal(button(form,"Google ile devam et"),null);
  assert.equal((form.querySelector('input[type="checkbox"]:not([required])') as HTMLInputElement).checked,false);
  (form.querySelector('[name="email"]') as HTMLInputElement).value="ornek@example.com";(form.querySelector('[name="password"]') as HTMLInputElement).value="synthetic-test-password";await click(form.querySelector('input[required][type="checkbox"]'));
  assert.ok(form.checkValidity());await act(async()=>{form.dispatchEvent(new dom.Event("submit",{bubbles:true,cancelable:true}) as unknown as Event);});
  assert.match(form.querySelector('[role="status"]')!.textContent!,/Gerçek hesap oluşturulmadı/);assert.equal(calls,0);assert.equal((form.querySelector('[name="password"]') as HTMLInputElement).value,"");
 } finally {globalThis.fetch=originalFetch;await f.close();}
});
