"use client";
import Image from "next/image";
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from "react";
import {useStoreMotion} from "./motion";

function usePlayback(){
 const {paused}=useStoreMotion();const ref=useRef<HTMLDivElement>(null);const [available,setAvailable]=useState(false);
 useEffect(()=>{const query=window.matchMedia("(prefers-reduced-motion: reduce)");const mobile=window.matchMedia("(max-width:700px)");let visible=true;const update=()=>setAvailable(visible&&!document.hidden&&!query.matches&&!mobile.matches);const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([e])=>{visible=e.isIntersecting;update();}):null;if(ref.current)observer?.observe(ref.current);query.addEventListener("change",update);mobile.addEventListener("change",update);document.addEventListener("visibilitychange",update);update();return()=>{observer?.disconnect();query.removeEventListener("change",update);mobile.removeEventListener("change",update);document.removeEventListener("visibilitychange",update);};},[]);
 return {ref,running:available&&!paused};
}
export function HeroMedia({src,children}:{src?:string;children:ReactNode}){
 const {ref,running}=usePlayback();const video=useRef<HTMLVideoElement>(null);const [playing,setPlaying]=useState(false);const stopped=useRef(false);
 const setStopped=(value:boolean)=>{stopped.current=value;};
 useEffect(()=>{const v=video.current;if(!v)return;if(running&&!stopped.current)void v.play().catch(()=>setPlaying(false));else v.pause();},[running,src]);
 return <div className="sf-hero-media" ref={ref}>{children}{src&&<><video ref={video} src={src} muted loop playsInline preload="none" aria-label="Koleksiyon tanıtım videosu" className={playing?"is-playing":""} onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>setPlaying(false)}/><button className="sf-media-control" onClick={()=>{setStopped(true);if(playing)video.current?.pause();else void video.current?.play().catch(()=>setPlaying(false));}} aria-pressed={playing}>{playing?"Videoyu durdur":"Videoyu başlat"}</button></>}</div>;
}
export type HomeSlide={src:string;alt:string;demo?:boolean};
export function HomeSlideshow({slides,intervalSeconds=6}:{slides:HomeSlide[];intervalSeconds?:number}){
 const {ref,running}=usePlayback();const [index,setIndex]=useState(0);const [stopped,setStopped]=useState(false);const [hover,setHover]=useState(false);const [focus,setFocus]=useState(false);const start=useRef<{x:number;y:number}|null>(null);const [ready,setReady]=useState<number[]>([]);const [failed,setFailed]=useState<number[]>([]);const [shown,setShown]=useState(0);const count=slides.length;const active=index%Math.max(1,count);
 const choose=(next:number)=>{setStopped(true);setIndex(next);if(ready.includes(next))setShown(next);};
 const move=(step:number)=>choose((active+step+count)%count);
 const rotating=running&&!stopped&&!hover&&!focus&&ready.includes(active)&&count>1;
 useEffect(()=>{if(!rotating)return;const timer=setTimeout(()=>{const next=(active+1)%count;setIndex(next);if(ready.includes(next))setShown(next);},intervalSeconds*1000);return()=>clearTimeout(timer);},[rotating,active,ready,count,intervalSeconds]);
 if(!count)return null;
 return <div ref={ref} className="sf-home-slideshow" role="region" aria-roledescription="slayt gösterisi" aria-label="Stil görselleri" tabIndex={0} onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();move(e.key==="ArrowRight"?1:-1);}}} onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocusCapture={()=>setFocus(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false);}} onTouchStart={e=>{start.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchEnd={e=>{if(start.current){const dx=e.changedTouches[0].clientX-start.current.x,dy=e.changedTouches[0].clientY-start.current.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)move(dx<0?1:-1);}start.current=null;}}>
 {slides.map((slide,i)=><div key={slide.src} className={"sf-home-slide"+(i===shown?" is-active":"")} aria-hidden={i!==shown}><Image unoptimized src={slide.src} alt={slide.alt} width={960} height={960} loading="lazy" onLoad={()=>{setReady(v=>v.includes(i)?v:[...v,i]);if(i===active)setShown(i);}} onError={()=>{setFailed(v=>v.includes(i)?v:[...v,i]);setStopped(true);}}/>{slide.demo&&<small>Temsili stil görseli</small>}</div>)}
 {active!==shown&&<p className="sf-slide-status" role="status">{failed.includes(active)?"Bu görsel yüklenemedi. Diğer görselleri inceleyebilirsiniz.":"Görsel yükleniyor…"}</p>}
 {count>1&&<div className="sf-slideshow-progress" aria-hidden="true"><span key={String(shown)+String(rotating)} style={{"--sf-slide-duration":intervalSeconds+"s",animationPlayState:rotating?"running":"paused"} as CSSProperties}/></div>}
 {count>1&&<div className="sf-slideshow-controls"><button onClick={()=>move(-1)} aria-label="Önceki görsel">←</button><span aria-live={stopped?"polite":"off"}>{String(shown+1).padStart(2,"0")} / {String(count).padStart(2,"0")}</span><button onClick={()=>move(1)} aria-label="Sonraki görsel">→</button><button onClick={()=>setStopped(v=>!v)} aria-label={stopped?"Slaytları başlat":"Slaytları durdur"} aria-pressed={stopped}>{stopped?"▶":"Ⅱ"}</button></div>}
 </div>;
}
