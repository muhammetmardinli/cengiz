import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";

import { serverEnvironment } from "@cengiz/config";
import {
  auditEvents,
  categories,
  categoryPaths,
  createDatabaseClient,
  stores,
} from "@cengiz/db";

const catalog = {
  kadin: {
    "Üst Giyim": ["Tişört", "Bluz", "Gömlek", "Triko", "Sweatshirt", "Kapüşonlu Üstler", "Hırka", "Yelek", "Ceket ve Blazer", "Tunik", "Body", "Büstiyer", "Crop Top", "Polo Yaka Üstler", "Şık ve Abiye Üstler", "Atlet ve Askılı Üstler", "Spor Üstler", "Kimono ve Panço"],
    "Alt Giyim": ["Pantolon", "Jean", "Etek", "Şort", "Tayt", "Eşofman Altı", "Kumaş Pantolon", "Spor Alt Giyim", "Deri Alt Giyim", "Triko Alt Giyim", "Tesettür Alt Giyim", "Ev Giyim Alt"],
    Takım: ["İkili Takım", "Üçlü Takım", "Triko Takım", "Eşofman Takım", "Keten Takım", "Klasik Takım", "Saten Takım", "Günlük Takım", "Abiye Takım", "Denim Takım", "Deri Takım", "Crop Takım", "Spor Takım", "Ev Giyim Takım"],
    "İç Giyim": ["Sütyen", "Külot", "İç Giyim Takımları", "Gecelik", "Pijama Takımları", "Sabahlık", "Atlet ve İçlik", "Çorap", "Jartiyer ve Aksesuar", "Fantezi İç Giyim"],
    Aksesuar: ["Çanta", "Takı", "Gözlük", "Kemer", "Şal ve Fular", "Şapka ve Bere", "Saç Aksesuarları", "Saat", "Cüzdan ve Kartlık", "Eldiven", "Boyun ve Baş Aksesuarları", "Moda Aksesuarı", "Diğer Aksesuarlar"],
  },
  erkek: {
    "Alt Giyim": ["Pantolon", "Jean", "Eşofman Altı", "Tayt", "Kargo Pantolon", "Günlük Alt Giyim", "Jogger Pantolon", "Şort"],
    "Üst Giyim": ["Tişört", "Gömlek", "Sweatshirt", "Triko", "Hırka", "Polo Yaka", "Ceket", "Yelek", "Mont", "Kaban ve Palto", "Mevsimlik Üst Giyim", "Kapüşonlu Üst Giyim", "Spor Üst Giyim", "Uzun Kollular", "Kısa Kollular"],
    Takım: ["İkili Takım", "Üçlü Takım", "Triko Takım", "Eşofman Takım", "Sweatshirt Takım", "Pijama Takım", "Tişört ve Şort Takım", "Kombin Takım", "Uzun Kollu Takım", "Kısa Kollu Takım"],
    "İç Giyim": ["Boxer", "Atlet", "Çorap", "Slip", "İç Giyim Takımı", "Pijama Takımı"],
    "Takı ve Aksesuar": ["Kemer", "Cüzdan", "Çanta", "Atkı", "Bere", "Eldiven", "Gözlük", "Kolye", "Anahtarlık", "Çakmak", "Saat", "Tespih", "Erkek Takı Kombin"],
    "Bakım ve Kozmetik": ["Parfüm", "Deodorant", "Kolonya", "Saç Şampuanı ve Duş Jeli", "Saç Kremi", "Saç Spreyi", "Saç Maskesi", "Sakal Bakım Yağı", "Sakal Şampuanı", "Cilt Bakımı", "Yüz Toniği", "Nemlendirici", "Yüz Maskesi", "Diş Fırçası", "Diş Macunu", "Erkek Bakım Setleri", "Doğal ve Organik Ürünler"],
  },
} as const;

type Node = {
  key: string;
  parentKey: string | null;
  department: "kadin" | "erkek";
  name: string;
  slug: string;
  position: number;
};

const slugify = (value: string) => value
  .toLocaleLowerCase("tr-TR")
  .replaceAll("ı", "i").replaceAll("ş", "s").replaceAll("ğ", "g")
  .replaceAll("ü", "u").replaceAll("ö", "o").replaceAll("ç", "c")
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const normalizedName = (value: string) => value.trim().toLocaleLowerCase("tr-TR");

function buildNodes(): Node[] {
  const nodes: Node[] = [];
  for (const [department, groups] of Object.entries(catalog) as ["kadin" | "erkek", Record<string, readonly string[]>][]) {
    nodes.push({ key: department, parentKey: null, department, name: department === "kadin" ? "Kadın" : "Erkek", slug: department, position: nodes.length });
    Object.entries(groups).forEach(([groupName, leaves], groupPosition) => {
      const groupKey = `${department}/${slugify(groupName)}`;
      const groupSlug = `${department}-${slugify(groupName)}`;
      nodes.push({ key: groupKey, parentKey: department, department, name: groupName, slug: groupSlug, position: groupPosition });
      leaves.forEach((name, position) => nodes.push({
        key: `${groupKey}/${slugify(name)}`,
        parentKey: groupKey,
        department,
        name,
        slug: `${groupSlug}-${slugify(name)}`,
        position,
      }));
    });
  }
  return nodes;
}

function validate(nodes: Node[]) {
  const keys = new Set<string>();
  const slugs = new Set<string>();
  for (const node of nodes) {
    if (!node.name || !node.slug || node.slug.length > 160) throw new Error(`Geçersiz kategori: ${node.key}`);
    if (keys.has(node.key)) throw new Error(`Yinelenen anahtar: ${node.key}`);
    if (slugs.has(node.slug)) throw new Error(`Yinelenen slug: ${node.slug}`);
    keys.add(node.key); slugs.add(node.slug);
    if (node.parentKey && !keys.has(node.parentKey)) throw new Error(`Üst kategori önce tanımlanmalı: ${node.key}`);
  }
}

const nodes = buildNodes();
validate(nodes);

const args = new Set(process.argv.slice(2));
if ([...args].some((arg) => !["--check", "--apply"].includes(arg))) throw new Error("Kullanım: npm run catalog:batmanlife -- [--check|--apply]");
if (args.has("--check")) {
  console.log(JSON.stringify({ ok: true, mode: "check", roots: 2, groups: Object.values(catalog).reduce((sum, groups) => sum + Object.keys(groups).length, 0), total: nodes.length }, null, 2));
  process.exit(0);
}

const env = serverEnvironment();
const client = createDatabaseClient("development");
try {
  const report = await client.db.transaction(async (tx) => {
    const [store] = await tx.select().from(stores).where(eq(stores.code, env.STORE_CODE));
    if (!store) throw new Error(`Mağaza bulunamadı: ${env.STORE_CODE}`);

    const existing = await tx.select().from(categories).where(eq(categories.storeId, store.id));
    const paths = await tx.select().from(categoryPaths).where(eq(categoryPaths.storeId, store.id));
    const resolved = new Map<string, string>();
    const planned: Array<Node & { id: string; parentId: string | null }> = [];
    const conflicts: string[] = [];
    let reused = 0;

    for (const node of nodes) {
      const parentId = node.parentKey ? resolved.get(node.parentKey) : null;
      if (node.parentKey && !parentId) throw new Error(`Üst kategori çözülemedi: ${node.key}`);
      const bySlug = existing.find((row) => row.slug === node.slug);
      if (bySlug) {
        if (normalizedName(bySlug.name) !== normalizedName(node.name) || (bySlug.parentId ?? null) !== parentId) conflicts.push(`${node.slug}: mevcut kayıt adı veya üst kategorisiyle uyuşmuyor`);
        else { resolved.set(node.key, bySlug.id); reused += 1; }
        continue;
      }
      const siblings = existing.filter((row) => (row.parentId ?? null) === parentId && normalizedName(row.name) === normalizedName(node.name));
      if (siblings.length > 1) { conflicts.push(`${node.key}: aynı üstte birden fazla eş adlı kayıt var`); continue; }
      if (siblings[0]) { resolved.set(node.key, siblings[0].id); reused += 1; continue; }
      const id = randomUUID();
      if (paths.some((path) => path.slug === node.slug && path.categoryId !== id)) { conflicts.push(`${node.slug}: kategori yolu kullanımda`); continue; }
      resolved.set(node.key, id);
      planned.push({ ...node, id, parentId });
    }

    if (conflicts.length) throw new Error(`Katalog çakışmaları:\n- ${conflicts.join("\n- ")}`);
    if (!args.has("--apply")) return { mode: "preview", store: store.code, existing: reused, toCreate: planned.length, created: 0 };

    for (const node of planned) {
      await tx.insert(categories).values({
        id: node.id, storeId: store.id, parentId: node.parentId, name: node.name, slug: node.slug,
        description: "", seoTitle: "", seoDescription: "", homeVisible: false,
        imageAlt: `${node.name} kategorisi`, departments: [node.department], pageMode: "list",
        menuVisible: false, status: "draft", position: node.position, version: 1,
      });
      await tx.insert(categoryPaths).values({ storeId: store.id, slug: node.slug, categoryId: node.id });
    }
    if (planned.length) await tx.insert(auditEvents).values({
      storeId: store.id, actorKind: "system", actorRef: "catalog-batmanlife",
      action: "catalog.bootstrap", entityKind: "category", entityRef: store.id,
    correlationId: randomUUID(),
    summary: {
      createdCount: String(planned.length),
      createdIds: planned.map((node) => node.id).join(","),
      createdSlugs: planned.map((node) => node.slug).join(","),
    },
    });
    return { mode: "apply", store: store.code, existing: reused, toCreate: planned.length, created: planned.length };
  });
  console.log(JSON.stringify(report, null, 2));
} finally {
  await client.close();
}
