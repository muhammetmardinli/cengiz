"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, Icon, DataState } from "@cengiz/ui";
import { notificationLabels, type NotificationFeed } from "@/lib/notification-contracts";
export function AdminNotifications({onOpen}:{onOpen:()=>void}){
 const router=useRouter();const [open,setOpen]=useState(false),[tab,setTab]=useState("unread"),[kind,setKind]=useState("all"),[priority,setPriority]=useState("all"),[page,setPage]=useState(1),[reload,setReload]=useState(0);
 const [feed,setFeed]=useState<NotificationFeed|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[actionError,setActionError]=useState(""),[working,setWorking]=useState(false);
 const query=new URLSearchParams({tab,kind,priority,page:String(page)}).toString();
 useEffect(()=>{
  let disposed=false,active:AbortController|undefined;
  const load=async()=>{
   if(disposed||active||document.visibilityState==="hidden")return;
   const controller=new AbortController();active=controller;setLoading(true);
   try{
    const response=await fetch("/api/admin-notifications?"+query,{cache:"no-store",credentials:"same-origin",signal:controller.signal});
    if(response.status===401||response.status===403){setFeed(null);setOpen(false);router.replace("/yonetim/giris");router.refresh();return;}
    if(!response.ok)throw Error("LOAD_FAILED");const data=await response.json() as NotificationFeed;
    if(!Array.isArray(data.items)||typeof data.unreadCount!=="number")throw Error("INVALID_RESPONSE");
    if(!disposed&&!controller.signal.aborted){setFeed(data);setError("");}
   }catch{if(!disposed&&!controller.signal.aborted)setError("Bildirimler yenilenemedi. Son kayıtlar güncel olmayabilir.");}
   finally{if(active===controller){active=undefined;if(!disposed)setLoading(false);}}
  };
  const onVisible=()=>{if(document.visibilityState==="hidden")active?.abort();else void load();};
  void load();const timer=setInterval(()=>void load(),30000);window.addEventListener("focus",onVisible);document.addEventListener("visibilitychange",onVisible);
  return()=>{disposed=true;active?.abort();clearInterval(timer);window.removeEventListener("focus",onVisible);document.removeEventListener("visibilitychange",onVisible);};
 },[query,reload,router]);
 async function command(input:object,href?:string){
  if(working)return;setWorking(true);setActionError("");
  try{
   const response=await fetch("/api/admin-notifications",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify(input)});
   if(!response.ok){if(response.status===401||response.status===403){setFeed(null);setOpen(false);router.replace("/yonetim/giris");router.refresh();return;}throw Error(response.status===409?"Bildirim bu sırada değişti. Güncel kaydı tekrar kontrol edin.":"İşlem kaydedilemedi. Yeniden deneyin.");}
   setReload(n=>n+1);if(href){setOpen(false);router.push(href);}
  }catch(e){setActionError(e instanceof Error?e.message:"İşlem kaydedilemedi.");setReload(n=>n+1);}
  finally{setWorking(false);}
 }
 function threshold(event:FormEvent<HTMLFormElement>){event.preventDefault();const raw=String(new FormData(event.currentTarget).get("threshold"));if(!/^\d+$/.test(raw)||Number(raw)>1_000_000_000){setActionError("Stok eşiği 0 ile 1.000.000.000 arasında tam sayı olmalı.");return;}void command({action:"threshold",value:Number(raw)});}
 const unread=feed?.items.filter(item=>!item.read&&!item.resolved)??[];
 return <>
  <Button variant="icon" className={`admin-notification-trigger${error?" admin-notification-trigger--error":""}`} aria-label={error?"Bildirimler yenilenemedi":feed?`Bildirimleri aç, ${feed.unreadCount} okunmamış`:"Bildirimler yükleniyor"} aria-haspopup="dialog" aria-expanded={open} onClick={()=>{onOpen();setOpen(true);setReload(n=>n+1);}}><Icon name="bell"/>{error?<span className="admin-notification-count" aria-hidden="true">!</span>:!!feed?.unreadCount&&<span className="admin-notification-count" aria-hidden="true">{feed.unreadCount>99?"99+":feed.unreadCount}</span>}</Button>
  <span className="ui-sr-only" role="status" aria-live="polite">{error?"Bildirim bağlantısı kesildi.":feed?`${feed.unreadCount} okunmamış yönetim bildirimi`:""}</span>
  <Dialog open={open} onClose={()=>setOpen(false)} title="Bildirim merkezi" variant="drawer">
   <div className="admin-notifications__summary"><div><strong>{feed?.unreadCount??"…"}</strong><span>okunmamış bildirim</span></div><Button disabled={loading||working} onClick={()=>setReload(n=>n+1)}>Yenile</Button></div>
   <div className="admin-segments" role="group" aria-label="Bildirim durumu">{[["unread","Okunmamış"],["all","Tümü"]].map(([value,label])=><Button key={value} aria-pressed={tab===value} variant={tab===value?"primary":"ghost"} onClick={()=>{setTab(value);setPage(1);}}>{label}</Button>)}</div>
   <div className="admin-notifications__filters"><label>Bildirim türü<select value={kind} onChange={e=>{setKind(e.target.value);setPage(1);}}><option value="all">Tüm türler</option>{Object.entries(notificationLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Önem<select value={priority} onChange={e=>{setPriority(e.target.value);setPage(1);}}><option value="all">Tüm önem düzeyleri</option><option value="critical">Önemli</option><option value="attention">Dikkat</option><option value="info">Bilgi</option></select></label></div>
   {(error||actionError)&&<div className="admin-notifications__error" role="alert"><p>{actionError||error}</p><Button onClick={()=>setReload(n=>n+1)}>Tekrar dene</Button></div>}
   <div className="admin-notifications__actions"><span role="status">{loading?"Güncelleniyor…":`${feed?.total??0} bildirim`}</span><Button disabled={!unread.length||working||loading||!!error} onClick={()=>void command({action:"read",items:unread.map(({id,revision})=>({id,revision})),read:true})}>Bu sayfayı okundu yap</Button></div>
   {!feed?<DataState kind={error?"error":"loading"} title={error?"Bildirimler yüklenemedi":"Bildirimler yükleniyor"}/>:!feed.items.length?<DataState title="Bu görünümde bildirim yok"><p>Yeni siparişler, müşteri talepleri, stok ve sistem uyarıları burada görünür.</p></DataState>:<ul className="admin-notifications__list" aria-busy={loading}>{feed.items.map(item=><li className={`admin-notification admin-notification--${item.priority}${item.read?" is-read":""}`} key={item.id}>
    <div className="admin-notification__meta"><span>{notificationLabels[item.kind]}</span><span>{item.resolved?"Çözüldü":({critical:"Önemli",attention:"Dikkat",info:"Bilgi"} as const)[item.priority]}</span>{!item.read&&<span className="admin-notification__new">Yeni</span>}</div>
    <a href={item.href} onClick={e=>{e.preventDefault();if(working)return;if(item.read){setOpen(false);router.push(item.href);}else void command({action:"read",items:[{id:item.id,revision:item.revision}],read:true},item.href);}}><strong>{item.title}</strong><p>{item.message}</p></a>
    <div className="admin-notification__footer"><time dateTime={item.occurredAt}>{new Intl.DateTimeFormat("tr-TR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Istanbul"}).format(new Date(item.occurredAt))}</time>{!item.resolved&&<button type="button" disabled={working||loading||!!error} onClick={()=>void command({action:"read",items:[{id:item.id,revision:item.revision}],read:!item.read})}>{item.read?"Okunmadı yap":"Okundu yap"}</button>}</div>
   </li>)}</ul>}
   <nav className="admin-notifications__pagination" aria-label="Bildirim sayfaları"><Button disabled={page===1||loading||working} onClick={()=>setPage(n=>n-1)}>Önceki</Button><span>Sayfa {page} / {Math.max(1,Math.ceil((feed?.total??0)/30))}</span><Button disabled={!feed||page*30>=feed.total||loading||working} onClick={()=>setPage(n=>n+1)}>Sonraki</Button></nav>
   {feed?.canSetThreshold&&<details className="admin-notifications__settings"><summary>Stok uyarı ayarı</summary><form onSubmit={threshold}><label>Mağaza düşük stok eşiği<input key={feed.lowStockThreshold} name="threshold" type="number" min={0} max={1_000_000_000} step={1} required defaultValue={feed.lowStockThreshold}/></label><p>0 yalnız tükenen stokları uyarır. Varyant için ayrıca tanımlanan pozitif eşik önceliklidir. Uyarılar kullanılabilir stoğa göre hesaplanır.</p><Button type="submit" disabled={working||loading}>Eşiği kaydet</Button></form></details>}
  </Dialog>
 </>;
}
