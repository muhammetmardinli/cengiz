ALTER TABLE "categories" ADD COLUMN "home_visible" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "image_focal_x" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "image_focal_y" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "image_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "image_alt" varchar(250) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "image_focal_x" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "image_focal_y" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "home_visible" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "menu_visible" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "departments" jsonb DEFAULT '["kadin"]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "content_documents" ADD COLUMN "publication_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "content_documents" ADD COLUMN "footer_visible" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "content_documents" ADD COLUMN "checkout_visible" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "content_documents" ADD COLUMN "display_position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "content_documents" ADD COLUMN "link_label" varchar(100) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "file_name" varchar(250) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "alt_text" varchar(250) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "focal_x" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "focal_y" integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_store_id_image_asset_id_media_assets_store_id_id_fk" FOREIGN KEY ("store_id","image_asset_id") REFERENCES "public"."media_assets"("store_id","id") ON DELETE no action ON UPDATE no action;