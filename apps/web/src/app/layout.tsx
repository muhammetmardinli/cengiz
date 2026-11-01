import type { Metadata } from "next";
import "./globals.css";
import "@cengiz/ui/styles.css";

export const metadata: Metadata = {
  title: "E-ticaret Altyapısı",
  description: "Yeniden kullanılabilir e-ticaret altyapısı geliştirme başlangıcı.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
