import Link from "next/link";
export default function HomePage() {
  return (
    <main className="page">
      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">Geliştirme ortamı</p>
        <h1 id="page-title">E-ticaret altyapısı</h1>
        <p>
          Yerel yönetim panelinden hesabınıza ve hazırlanan mağaza araçlarına erişebilirsiniz.
          Müşteri mağazası ve ticari işlemler geliştiriliyor.
        </p>
        <p><Link href="/yonetim">Yönetim panelini aç →</Link></p>
      </section>
    </main>
  );
}
