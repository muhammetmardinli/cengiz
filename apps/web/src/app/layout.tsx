import type { Metadata } from "next";
import "./globals.css";
import "@cengiz/ui/styles.css";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "BatmanLife",
  description: "BatmanLife kadın ve erkek giyim koleksiyonlarını keşfedin.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
