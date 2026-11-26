-- Keep SQL and browser normalization identical for decomposed and Latin accents.
CREATE OR REPLACE FUNCTION public.catalog_search_normalize(value text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
 SELECT trim(regexp_replace(lower(translate(regexp_replace(normalize(coalesce(value,''),NFKD),U&'[\0300-\036F]','','g'),'ÇçĞğIİıÖöŞşÜüÂâÎîÛû','ccggiiioossuuaaiiuu')),'[^a-z0-9]+',' ','g'))
$$;
--> statement-breakpoint
DO $$DECLARE r record;BEGIN FOR r IN SELECT store_id,id FROM products WHERE status='published' ORDER BY store_id,id LOOP PERFORM public.catalog_search_refresh(r.store_id,r.id);END LOOP;END $$;
