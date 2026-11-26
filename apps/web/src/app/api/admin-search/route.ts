import { ilike, or, eq, and, sql } from "drizzle-orm";
import { staffRuntime } from "@cengiz/auth/runtime";
import { createDatabaseClient, products, orders, customerProfiles } from "@cengiz/db";
export const runtime = "nodejs";
export async function GET(request: Request) {
  let context;
  try { context = await (await staffRuntime()).panelContext(new Headers(request.headers)); }
  catch { return Response.json({ error: "UNAUTHORIZED" }, { status: 401 }); }
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return Response.json([]);
  const safe = q.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
  const client = createDatabaseClient("development");
  try {
    const items: { title: string; path: string; kind: string }[] = [];
    if (context.permissions.includes("products.read")) {
      const rows = await client.db.select({ id: products.id, name: products.title }).from(products).where(and(eq(products.storeId, context.storeId), ilike(products.title, `%${safe}%`))).limit(5);
      items.push(...rows.map(x => ({ title: x.name, path: `/yonetim/urunler/${x.id}`, kind: "Ürün" })));
    }
    if (context.permissions.includes("customers.read")) {
      const rows = await client.db.select({ id: customerProfiles.id, name: customerProfiles.name, email: customerProfiles.email }).from(customerProfiles).where(and(eq(customerProfiles.storeId, context.storeId), or(ilike(customerProfiles.name, `%${safe}%`), ilike(customerProfiles.email, `%${safe}%`)))).limit(5);
      items.push(...rows.map(x => ({ title: `${x.name} · ${x.email}`, path: `/yonetim/musteriler/${x.id}`, kind: "Müşteri" })));
    }
    if (context.permissions.includes("operations.read") && /^[a-f0-9-]{2,36}$/i.test(q)) {
      const rows = await client.db.select({ id: orders.id }).from(orders).where(and(eq(orders.storeId, context.storeId), ilike(sql`${orders.id}::text`, `${safe}%`))).limit(5);
      items.push(...rows.map(x => ({ title: `Sipariş ${x.id.slice(0, 8)}`, path: `/yonetim/siparisler?id=${x.id}`, kind: "Sipariş" })));
    }
    return Response.json(items, { headers: { "cache-control": "private, no-store" } });
  } finally { await client.close(); }
}
