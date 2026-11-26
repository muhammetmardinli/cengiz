"use client";
export default function ErrorPage({reset}:{reset:()=>void}){return <main id="sf-main" className="sf-container sf-empty"><h1>Mağaza şu anda yüklenemedi.</h1><p>Bağlantı sorunu nedeniyle bu alan gösterilemiyor.</p><button className="sf-button" onClick={reset}>Yeniden dene</button></main>;}

