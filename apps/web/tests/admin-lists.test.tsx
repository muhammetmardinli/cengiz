import assert from 'node:assert/strict';
import {after,test} from 'node:test';
import React,{act} from 'react';
import {Window} from 'happy-dom';
import {DataTable} from '@cengiz/ui';
const dom=new Window();Object.assign(globalThis,{React,window:dom,document:dom.document,HTMLElement:dom.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});after(()=>dom.happyDOM.close());
test('list selection previews eligibility, executes once, and retains failed records',async()=>{
 const host=document.createElement('div');document.body.append(host);const {createRoot}=await import('react-dom/client');const root=createRoot(host);const calls:string[]=[];
 const rows=[{id:'a',name:'A',amount:1000n,eligible:true},{id:'b',name:'B',amount:20n,eligible:true},{id:'c',name:'C',amount:300n,eligible:false}];
 const click=async(selector:string)=>act(async()=>host.querySelector<HTMLElement>(selector)!.click());
 try{await act(async()=>root.render(<DataTable caption="Test" rows={rows} rowKey={r=>r.id} columns={[{id:'name',title:'Ad',cell:r=>r.name},{id:'amount',title:'Tutar',value:r=>r.amount,cell:r=>String(r.amount)}]} bulkActions={[{id:'prepare',label:'Hazırla',eligible:r=>r.eligible,run:async r=>{calls.push(r.id);if(r.id==='b')throw Error('Stok değişti');}}]}/>));
 await click('thead th:last-child button');assert.equal(host.querySelector('tbody tr td:nth-child(2)')?.textContent,'B');
 await click('thead input');await act(async()=>[...host.querySelectorAll('button')].find(b=>b.textContent==='Hazırla')!.click());
 assert.equal(calls.length,0);assert.match(host.textContent!,/3 seçili kayıttan 2 kayıt/);
 await act(async()=>[...host.querySelectorAll('button')].find(b=>b.textContent==='Onayla ve uygula')!.click());
 assert.deepEqual(calls,['a','b']);assert.match(host.textContent!,/1 başarılı, 1 uygulanamadı/);assert.match(host.textContent!,/Stok değişti/);
 assert.equal(host.querySelector<HTMLInputElement>('input[aria-label="Kaydı seç: a"]')!.checked,false);assert.equal(host.querySelector<HTMLInputElement>('input[aria-label="Kaydı seç: b"]')!.checked,true);
 const input=host.querySelector<HTMLInputElement>('input[aria-label="Test · Ad filtresi"]')!;
 await act(async()=>{Object.getOwnPropertyDescriptor(dom.HTMLInputElement.prototype,'value')!.set!.call(input,'B');input.dispatchEvent(new dom.Event('input',{bubbles:true}) as unknown as Event);});
 assert.equal(host.querySelectorAll('tbody tr').length,1);assert.match(host.textContent!,/0 seçili/);
 }finally{await act(async()=>root.unmount());host.remove();}
});
