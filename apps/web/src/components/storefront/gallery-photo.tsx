"use client";
import {useState} from "react";
import type {PublicImage} from "@cengiz/catalog/storefront-contracts";
import {LiveImage} from "./client";

/** Retain the last decoded photo until its replacement has actually loaded. */
export function GalleryPhoto({image,title}:{image:PublicImage;title:string}) {
 const [shown,setShown]=useState(image);
 const [previous,setPrevious]=useState(image);
 const [failed,setFailed]=useState<string|null>(null);
 const changing=shown.id!==image.id;
 return <div className="sf-gallery-frame" aria-busy={changing&&failed!==image.id}>
  <div aria-hidden="true"><LiveImage id={previous.id} alt="" width={previous.width} height={previous.height} sources={previous.sources} sizes="(max-width:700px) 100vw, 55vw" kind="medium" priority/></div>
  <div className="sf-gallery-current" key={shown.id}><LiveImage id={shown.id} alt={shown.alt||title} width={shown.width} height={shown.height} sources={shown.sources} sizes="(max-width:700px) 100vw, 55vw" kind="medium" priority/></div>
  {changing&&<div key={image.id} className="sf-gallery-incoming" aria-hidden="true"><LiveImage id={image.id} alt="" width={image.width} height={image.height} sources={image.sources} sizes="(max-width:700px) 100vw, 55vw" kind="medium" priority onLoad={()=>{setPrevious(shown);setShown(image);}} onError={()=>setFailed(image.id)}/></div>}
  {changing&&<span className="sf-gallery-status" role="status">{failed===image.id?"Fotoğraf yüklenemedi. Başka bir görsel seçebilirsiniz.":"Fotoğraf yükleniyor…"}</span>}
 </div>;
}
