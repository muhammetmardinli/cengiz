import type { Metadata } from "next";
import { PreviewProvider } from "@/components/storefront-demo/shell";
import "./storefront.css";
export const metadata: Metadata = { title: {default:"CE Giyim · Mağaza tasarımı",template:"%s · CE Giyim tasarım"}, description:"IP-26: Örnek görseller ve sentetik içerikle müşteri mağazası tasarım önizlemesi.", robots:{index:false,follow:false} };
export default function PreviewLayout({children}:{children:React.ReactNode}) {return <PreviewProvider>{children}</PreviewProvider>;}
