import {sql} from "drizzle-orm";
import type {createDatabaseClient} from "@cengiz/db";
export async function seoAudit(db:ReturnType<typeof createDatabaseClient>["db"],storeId:string){const r=await db.execute(sql`
 WITH entries AS(
 SELECT 'product' kind,id,title,seo_title,seo_description,'/yonetim/urunler/'||id href FROM products WHERE store_id=${storeId} AND status='published'
 UNION ALL SELECT 'category',id,name,seo_title,seo_description,'/yonetim/kategoriler' FROM categories WHERE store_id=${storeId} AND status='published'
 UNION ALL SELECT 'collection',id,name,seo_title,seo_description,'/yonetim/koleksiyonlar' FROM collections WHERE store_id=${storeId} AND status='published'
 UNION ALL SELECT 'page',d.id,r.title,r.seo_title,r.seo_description,'/yonetim/icerik' FROM content_documents d JOIN LATERAL(SELECT title,seo_title,seo_description FROM content_revisions WHERE store_id=d.store_id AND document_id=d.id AND effective_at<=now() ORDER BY effective_at DESC,version DESC LIMIT 1)r ON true WHERE d.store_id=${storeId} AND d.kind='page' AND d.publication_enabled AND d.published_revision_id IS NOT NULL
 ), checked AS(SELECT *,count(*) OVER(PARTITION BY lower(trim(coalesce(nullif(seo_title,''),title)))) duplicates FROM entries)
 SELECT kind,id,title,href,array_remove(ARRAY[CASE WHEN seo_title='' THEN 'Özel SEO başlığı boş; içerik başlığı kullanılır.' END,CASE WHEN seo_description='' THEN 'Özel SEO açıklaması boş; yayımlanan metinden türetilir.' END,CASE WHEN duplicates>1 THEN 'Aynı arama başlığı başka bir kayıtta da var.' END,CASE WHEN length(seo_title)>60 THEN 'Başlık uzun; arama görünümünde kısalabilir.' END,CASE WHEN length(seo_description)>155 THEN 'Açıklama uzun; arama görünümünde kısalabilir.' END],NULL) issues FROM checked ORDER BY kind,title,id LIMIT 2000
 `);return {items:r.rows.filter(x=>(x.issues as string[]).length),checked:r.rows.length,limited:r.rows.length===2000};}
