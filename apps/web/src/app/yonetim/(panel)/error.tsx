"use client";
import { Button, DataState, Panel } from "@cengiz/ui";
export default function PanelError({ reset }: { reset: () => void }) {
  return <div className="ui-theme"><h1>Sayfa yüklenemedi</h1><Panel title="Bağlantıyı kontrol edin"><DataState kind="error" title="Bilgiler alınamadı" action={<Button onClick={reset}>Yeniden dene</Button>}><p>Bir süre sonra yeniden deneyebilirsiniz.</p></DataState></Panel></div>;
}
