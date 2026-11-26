CREATE TABLE "product_paths" (
	"store_id" uuid NOT NULL,
	"slug" varchar(160) NOT NULL,
	"product_id" uuid NOT NULL,
	CONSTRAINT "product_paths_store_id_slug_pk" PRIMARY KEY("store_id","slug")
);
--> statement-breakpoint
CREATE TABLE "product_variants" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"sku" varchar(64) NOT NULL,
	"barcode" varchar(64) DEFAULT '' NOT NULL,
	"option_values" jsonb NOT NULL,
	"combination_key" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"retired" boolean DEFAULT false NOT NULL,
	"weight_grams" integer,
	"length_mm" integer,
	"width_mm" integer,
	"height_mm" integer,
	CONSTRAINT "variant_sku_canonical" CHECK ("product_variants"."sku" = upper("product_variants"."sku") AND length("product_variants"."sku") > 0),
	CONSTRAINT "variant_dimensions_valid" CHECK (("product_variants"."weight_grams" IS NULL OR "product_variants"."weight_grams" BETWEEN 0 AND 1000000) AND ("product_variants"."length_mm" IS NULL OR "product_variants"."length_mm" BETWEEN 0 AND 100000) AND ("product_variants"."width_mm" IS NULL OR "product_variants"."width_mm" BETWEEN 0 AND 100000) AND ("product_variants"."height_mm" IS NULL OR "product_variants"."height_mm" BETWEEN 0 AND 100000))
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"brand" varchar(100) DEFAULT '' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"seo_title" varchar(70) DEFAULT '' NOT NULL,
	"seo_description" varchar(160) DEFAULT '' NOT NULL,
	"options" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tax_class_id" uuid NOT NULL,
	"status" varchar(16) DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_status_valid" CHECK ("products"."status" IN ('draft','published','archived')),
	CONSTRAINT "product_version_positive" CHECK ("products"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "tax_classes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"basis_points" integer NOT NULL,
	CONSTRAINT "tax_rate_valid" CHECK ("tax_classes"."basis_points" BETWEEN 0 AND 10000)
);
--> statement-breakpoint
CREATE TABLE "variant_prices" (
	"variant_id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"currency" varchar(3) DEFAULT 'TRY' NOT NULL,
	"amount_minor" bigint NOT NULL,
	"compare_at_minor" bigint,
	"cost_minor" bigint,
	CONSTRAINT "price_currency_valid" CHECK ("variant_prices"."currency" = 'TRY'),
	CONSTRAINT "price_amount_valid" CHECK ("variant_prices"."amount_minor" BETWEEN 0 AND 999999999999 AND ("variant_prices"."compare_at_minor" IS NULL OR ("variant_prices"."compare_at_minor" > "variant_prices"."amount_minor" AND "variant_prices"."compare_at_minor" <= 999999999999)) AND ("variant_prices"."cost_minor" IS NULL OR "variant_prices"."cost_minor" BETWEEN 0 AND 999999999999))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "variant_store_id_unique" ON "product_variants" USING btree ("store_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "variant_store_sku_unique" ON "product_variants" USING btree ("store_id","sku");
--> statement-breakpoint
CREATE UNIQUE INDEX "variant_product_combination_unique" ON "product_variants" USING btree ("product_id","combination_key") WHERE "product_variants"."retired" = false;
--> statement-breakpoint
CREATE INDEX "variant_store_product_idx" ON "product_variants" USING btree ("store_id","product_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "products_store_id_unique" ON "products" USING btree ("store_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "products_store_slug_unique" ON "products" USING btree ("store_id","slug");
--> statement-breakpoint
CREATE INDEX "products_store_updated_idx" ON "products" USING btree ("store_id","updated_at","id");
--> statement-breakpoint
CREATE INDEX "products_store_status_idx" ON "products" USING btree ("store_id","status");
--> statement-breakpoint
CREATE UNIQUE INDEX "tax_store_id_unique" ON "tax_classes" USING btree ("store_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "tax_store_rate_unique" ON "tax_classes" USING btree ("store_id","basis_points");
--> statement-breakpoint
ALTER TABLE "product_paths" ADD CONSTRAINT "product_paths_store_id_product_id_products_store_id_id_fk" FOREIGN KEY ("store_id","product_id") REFERENCES "public"."products"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_store_id_product_id_products_store_id_id_fk" FOREIGN KEY ("store_id","product_id") REFERENCES "public"."products"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_store_id_tax_class_id_tax_classes_store_id_id_fk" FOREIGN KEY ("store_id","tax_class_id") REFERENCES "public"."tax_classes"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tax_classes" ADD CONSTRAINT "tax_classes_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "variant_prices" ADD CONSTRAINT "variant_prices_store_id_variant_id_product_variants_store_id_id_fk" FOREIGN KEY ("store_id","variant_id") REFERENCES "public"."product_variants"("store_id","id") ON DELETE no action ON UPDATE no action;
