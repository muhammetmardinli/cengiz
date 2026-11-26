CREATE TABLE "product_search_documents" (
	"store_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"title" text NOT NULL,
	"normalized_title" text NOT NULL,
	"document" text NOT NULL,
	"skus" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_search_documents_store_id_product_id_pk" PRIMARY KEY("store_id","product_id")
);
--> statement-breakpoint
ALTER TABLE "content_documents" ADD COLUMN "seo_title" varchar(70) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "content_documents" ADD COLUMN "seo_description" varchar(160) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "seo_title" varchar(70) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD COLUMN "seo_description" varchar(160) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_search_documents" ADD CONSTRAINT "product_search_documents_store_id_product_id_products_store_id_id_fk" FOREIGN KEY ("store_id","product_id") REFERENCES "public"."products"("store_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_search_store_idx" ON "product_search_documents" USING btree ("store_id");
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE FUNCTION public.catalog_search_normalize(value text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
 SELECT trim(regexp_replace(lower(translate(coalesce(value,''),'ÇçĞğIİıÖöŞşÜüÂâÎîÛû','ccggiiioossuuaaiiuu')),'[^a-z0-9]+',' ','g'))
$$;
--> statement-breakpoint
CREATE INDEX product_search_trgm_idx ON product_search_documents USING gin(document gin_trgm_ops);
--> statement-breakpoint
CREATE FUNCTION public.catalog_search_refresh(s uuid,p uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.products WHERE store_id=s AND id=p AND status='published') THEN DELETE FROM public.product_search_documents WHERE store_id=s AND product_id=p; RETURN; END IF;
 INSERT INTO public.product_search_documents(store_id,product_id,title,normalized_title,document,skus,updated_at)
 SELECT s,p,x.title,public.catalog_search_normalize(x.title),public.catalog_search_normalize(x.title||' '||x.brand||' '||x.tags::text||' '||jsonb_path_query_array(x.options,'$[*].values[*]')::text||' '||coalesce((SELECT string_agg(sku,' ') FROM public.product_variants WHERE store_id=s AND product_id=p AND active AND NOT retired),'')||' '||coalesce((SELECT string_agg(c.name,' ') FROM public.product_categories pc JOIN public.categories c ON c.store_id=pc.store_id AND c.id=pc.category_id WHERE pc.store_id=s AND pc.product_id=p AND c.status='published' AND NOT EXISTS(WITH RECURSIVE parents AS(SELECT id,parent_id,status FROM public.categories WHERE store_id=s AND id=c.id UNION ALL SELECT a.id,a.parent_id,a.status FROM public.categories a JOIN parents b ON b.parent_id=a.id WHERE a.store_id=s) SELECT 1 FROM parents WHERE status<>'published')),'')),coalesce((SELECT jsonb_agg(public.catalog_search_normalize(sku)) FROM public.product_variants WHERE store_id=s AND product_id=p AND active AND NOT retired),'[]'),clock_timestamp()
 FROM public.products x WHERE x.store_id=s AND x.id=p
 ON CONFLICT(store_id,product_id) DO UPDATE SET title=EXCLUDED.title,normalized_title=EXCLUDED.normalized_title,document=EXCLUDED.document,skus=EXCLUDED.skus,updated_at=EXCLUDED.updated_at;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.catalog_search_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE s uuid;p uuid;r record;
BEGIN
 s=CASE WHEN TG_OP='DELETE' THEN OLD.store_id ELSE NEW.store_id END;
 IF TG_TABLE_NAME='categories' THEN
  FOR r IN SELECT id FROM public.products WHERE store_id=s AND status='published' ORDER BY id LOOP PERFORM public.catalog_search_refresh(s,r.id); END LOOP;
 ELSE
  IF TG_TABLE_NAME='products' THEN p=CASE WHEN TG_OP='DELETE' THEN OLD.id ELSE NEW.id END; ELSE p=CASE WHEN TG_OP='DELETE' THEN OLD.product_id ELSE NEW.product_id END; END IF;
  PERFORM public.catalog_search_refresh(s,p);
 END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER product_search_changed AFTER INSERT OR UPDATE OF title,brand,tags,options,status OR DELETE ON products FOR EACH ROW EXECUTE FUNCTION public.catalog_search_event();
--> statement-breakpoint
CREATE TRIGGER variant_search_changed AFTER INSERT OR UPDATE OF sku,active,retired OR DELETE ON product_variants FOR EACH ROW EXECUTE FUNCTION public.catalog_search_event();
--> statement-breakpoint
CREATE TRIGGER category_search_changed AFTER INSERT OR UPDATE OF name,status,parent_id OR DELETE ON categories FOR EACH ROW EXECUTE FUNCTION public.catalog_search_event();
--> statement-breakpoint
CREATE TRIGGER assignment_search_changed AFTER INSERT OR UPDATE OR DELETE ON product_categories FOR EACH ROW EXECUTE FUNCTION public.catalog_search_event();
--> statement-breakpoint
DO $$DECLARE r record;BEGIN FOR r IN SELECT store_id,id FROM products WHERE status='published' ORDER BY store_id,id LOOP PERFORM public.catalog_search_refresh(r.store_id,r.id);END LOOP;END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.catalog_search_refresh(uuid,uuid),public.catalog_search_event() FROM PUBLIC;
--> statement-breakpoint
GRANT SELECT ON product_search_documents TO CURRENT_USER;
