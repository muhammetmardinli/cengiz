"use client";
import { Button, DataState } from "@cengiz/ui";
export default function ErrorPage({ retry }: { retry: () => void }) { return <DataState kind="error" title="Ürün bilgileri alınamadı" action={<Button onClick={retry}>Yeniden dene</Button>}><p>Bağlantıyı kontrol edip tekrar deneyin.</p></DataState>; }
