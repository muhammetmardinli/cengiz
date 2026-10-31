import type { Metadata } from "next";
import "./globals.css";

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
