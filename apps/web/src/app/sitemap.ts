import type {MetadataRoute} from "next";
import {sql} from "drizzle-orm";
import {publicCatalog,storeIdentity,liveCategories,storeClient} from "@/lib/storefront";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const s=await storeIdentity(),catalog=await publicCatalog();if(!s.indexingEnabled)return [];
 const [products,cats,pages,groups]=await Promise.all([catalog.sitemap(),liveCategories(),storeClient().db.execute(sql`SELECT d.key,max(r.published_at) updated_at FROM content_documents d JOIN content_revisions r ON r.store_id=d.store_id AND r.document_id=d.id WHERE d.store_id=${s.id} AND d.kind='page' AND d.publication_enabled AND d.published_revision_id IS NOT NULL AND r.effective_at<=now() GROUP BY d.key`),storeClient().db.execute(sql`SELECT slug,updated_at FROM collections WHERE store_id=${s.id} AND status='published'`)]);
 return [{url:s.origin+"/"},{url:s.origin+"/erkek"},{url:s.origin+"/kadin/tum-urunler"},{url:s.origin+"/erkek/tum-urunler"},...products.map(p=>({url:s.origin+"/urun/"+p.slug,lastModified:p.updatedAt})),...cats.flatMap(c=>c.departments.map(d=>({url:s.origin+"/"+d+"/"+c.path,...(c.updatedAt?{lastModified:new Date(c.updatedAt)}:{})}))),...groups.rows.map(c=>({url:s.origin+"/koleksiyon/"+c.slug,lastModified:new Date(c.updated_at as string)})),...pages.rows.map(n=>({url:s.origin+"/sayfa/"+n.key,lastModified:new Date(n.updated_at as string)}))];
}
