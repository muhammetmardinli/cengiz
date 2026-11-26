CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"source" jsonb NOT NULL,
	"content_type" varchar(32) NOT NULL,
	"bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"status" varchar(16) DEFAULT 'processing' NOT NULL,
	"error_code" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_asset_status_valid" CHECK ("media_assets"."status" IN ('processing', 'ready', 'error', 'detached')),
	CONSTRAINT "media_asset_bytes_valid" CHECK ("media_assets"."bytes" > 0 AND "media_assets"."bytes" <= 10000000),
	CONSTRAINT "media_asset_dimensions_valid" CHECK (("media_assets"."width" IS NULL OR "media_assets"."width" BETWEEN 1 AND 10000) AND ("media_assets"."height" IS NULL OR "media_assets"."height" BETWEEN 1 AND 10000))
);
--> statement-breakpoint
CREATE TABLE "media_derivatives" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"asset_id" uuid NOT NULL,
	"kind" varchar(16) NOT NULL,
	"reference" jsonb NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_derivative_kind_valid" CHECK ("media_derivatives"."kind" IN ('small', 'medium', 'large'))
);
--> statement-breakpoint
CREATE TABLE "product_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"asset_id" uuid NOT NULL,
	"variant_id" uuid,
	"role" varchar(16) DEFAULT 'gallery' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"alt_text" varchar(250) DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_media_role_valid" CHECK ("product_media"."role" IN ('cover', 'gallery')),
	CONSTRAINT "product_media_position_valid" CHECK ("product_media"."position" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "media_assets_store_id_unique" ON "media_assets" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_derivatives" ADD CONSTRAINT "media_derivatives_store_id_asset_id_media_assets_store_id_id_fk" FOREIGN KEY ("store_id","asset_id") REFERENCES "public"."media_assets"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_media" ADD CONSTRAINT "product_media_store_id_product_id_products_store_id_id_fk" FOREIGN KEY ("store_id","product_id") REFERENCES "public"."products"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_media" ADD CONSTRAINT "product_media_store_id_asset_id_media_assets_store_id_id_fk" FOREIGN KEY ("store_id","asset_id") REFERENCES "public"."media_assets"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_media" ADD CONSTRAINT "product_media_store_id_variant_id_product_variants_store_id_id_fk" FOREIGN KEY ("store_id","variant_id") REFERENCES "public"."product_variants"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "media_assets_store_status_idx" ON "media_assets" USING btree ("store_id","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "media_derivative_kind_unique" ON "media_derivatives" USING btree ("asset_id","kind");--> statement-breakpoint
CREATE INDEX "media_derivatives_store_asset_idx" ON "media_derivatives" USING btree ("store_id","asset_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_media_asset_unique" ON "product_media" USING btree ("product_id","asset_id");--> statement-breakpoint
CREATE INDEX "product_media_product_order_idx" ON "product_media" USING btree ("store_id","product_id","position","id");