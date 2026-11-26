CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"parent_id" uuid,
	"name" varchar(160) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"seo_title" varchar(70) DEFAULT '' NOT NULL,
	"seo_description" varchar(160) DEFAULT '' NOT NULL,
	"image_asset_id" uuid,
	"image_alt" varchar(250) DEFAULT '' NOT NULL,
	"status" varchar(16) DEFAULT 'draft' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_no_self_parent" CHECK ("categories"."parent_id" IS NULL OR "categories"."parent_id" <> "categories"."id"),
	CONSTRAINT "category_status_valid" CHECK ("categories"."status" IN ('draft','published','archived')),
	CONSTRAINT "category_version_positive" CHECK ("categories"."version" > 0),
	CONSTRAINT "category_position_valid" CHECK ("categories"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "category_paths" (
	"store_id" uuid NOT NULL,
	"slug" varchar(160) NOT NULL,
	"category_id" uuid NOT NULL,
	CONSTRAINT "category_paths_store_id_slug_pk" PRIMARY KEY("store_id","slug")
);
--> statement-breakpoint
CREATE TABLE "collection_items" (
	"store_id" uuid NOT NULL,
	"collection_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "collection_items_store_id_collection_id_product_id_pk" PRIMARY KEY("store_id","collection_id","product_id"),
	CONSTRAINT "collection_item_position_valid" CHECK ("collection_items"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "collection_paths" (
	"store_id" uuid NOT NULL,
	"slug" varchar(160) NOT NULL,
	"collection_id" uuid NOT NULL,
	CONSTRAINT "collection_paths_store_id_slug_pk" PRIMARY KEY("store_id","slug")
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(160) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"seo_title" varchar(70) DEFAULT '' NOT NULL,
	"seo_description" varchar(160) DEFAULT '' NOT NULL,
	"type" varchar(8) NOT NULL,
	"rules" jsonb,
	"status" varchar(16) DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"evaluated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collection_type_valid" CHECK ("collections"."type" IN ('manual','rule')),
	CONSTRAINT "collection_status_valid" CHECK ("collections"."status" IN ('draft','published','archived')),
	CONSTRAINT "collection_version_positive" CHECK ("collections"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "product_categories" (
	"store_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	CONSTRAINT "product_categories_store_id_product_id_category_id_pk" PRIMARY KEY("store_id","product_id","category_id")
);
--> statement-breakpoint
CREATE INDEX "categories_parent_order_idx" ON "categories" USING btree ("store_id","parent_id","position","id");
--> statement-breakpoint
CREATE INDEX "collections_store_status_idx" ON "collections" USING btree ("store_id","status");
--> statement-breakpoint
CREATE INDEX "product_categories_category_idx" ON "product_categories" USING btree ("store_id","category_id","product_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "categories_store_id_unique" ON "categories" USING btree ("store_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "categories_store_slug_unique" ON "categories" USING btree ("store_id","slug");
--> statement-breakpoint
CREATE UNIQUE INDEX "collection_position_unique" ON "collection_items" USING btree ("store_id","collection_id","position");
--> statement-breakpoint
CREATE UNIQUE INDEX "collections_store_id_unique" ON "collections" USING btree ("store_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "collections_store_slug_unique" ON "collections" USING btree ("store_id","slug");
--> statement-breakpoint
CREATE UNIQUE INDEX "product_primary_category_unique" ON "product_categories" USING btree ("store_id","product_id") WHERE "product_categories"."is_primary" = true;
--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_store_id_parent_id_categories_store_id_id_fk" FOREIGN KEY ("store_id","parent_id") REFERENCES "public"."categories"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_store_id_image_asset_id_media_assets_store_id_id_fk" FOREIGN KEY ("store_id","image_asset_id") REFERENCES "public"."media_assets"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "category_paths" ADD CONSTRAINT "category_paths_store_id_category_id_categories_store_id_id_fk" FOREIGN KEY ("store_id","category_id") REFERENCES "public"."categories"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_store_id_collection_id_collections_store_id_id_fk" FOREIGN KEY ("store_id","collection_id") REFERENCES "public"."collections"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_store_id_product_id_products_store_id_id_fk" FOREIGN KEY ("store_id","product_id") REFERENCES "public"."products"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "collection_paths" ADD CONSTRAINT "collection_paths_store_id_collection_id_collections_store_id_id_fk" FOREIGN KEY ("store_id","collection_id") REFERENCES "public"."collections"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_store_id_product_id_products_store_id_id_fk" FOREIGN KEY ("store_id","product_id") REFERENCES "public"."products"("store_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_store_id_category_id_categories_store_id_id_fk" FOREIGN KEY ("store_id","category_id") REFERENCES "public"."categories"("store_id","id") ON DELETE no action ON UPDATE no action;
