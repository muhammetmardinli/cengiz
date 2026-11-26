CREATE TABLE "inventory_balances" (
	"store_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"physical" integer DEFAULT 0 NOT NULL,
	"unsellable" integer DEFAULT 0 NOT NULL,
	"reserved" integer DEFAULT 0 NOT NULL,
	"low_threshold" integer DEFAULT 0 NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inventory_balances_store_id_variant_id_pk" PRIMARY KEY("store_id","variant_id"),
	CONSTRAINT "inventory_nonnegative" CHECK ("inventory_balances"."physical" >= 0 AND "inventory_balances"."unsellable" >= 0 AND "inventory_balances"."reserved" >= 0 AND "inventory_balances"."low_threshold" >= 0 AND "inventory_balances"."version" > 0 AND "inventory_balances"."physical" >= "inventory_balances"."unsellable" + "inventory_balances"."reserved")
);
--> statement-breakpoint
CREATE TABLE "inventory_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"reservation_id" uuid,
	"kind" varchar(32) NOT NULL,
	"quantity" integer NOT NULL,
	"reason" varchar(500) NOT NULL,
	"actor_kind" varchar(16) NOT NULL,
	"actor_ref" varchar(160) NOT NULL,
	"source_ref" varchar(160),
	"physical_before" integer NOT NULL,
	"physical_after" integer NOT NULL,
	"unsellable_before" integer NOT NULL,
	"unsellable_after" integer NOT NULL,
	"reserved_before" integer NOT NULL,
	"reserved_after" integer NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inventory_movement_quantity_valid" CHECK ("inventory_movements"."quantity" >= 0),
	CONSTRAINT "inventory_movement_kind_valid" CHECK ("inventory_movements"."kind" IN ('add','remove','count','quarantine','release_quarantine','reserve','release_reservation','expire','sale','late_sale','return_accept','review'))
);
--> statement-breakpoint
CREATE TABLE "inventory_reservation_items" (
	"store_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "inventory_reservation_items_store_id_reservation_id_variant_id_pk" PRIMARY KEY("store_id","reservation_id","variant_id"),
	CONSTRAINT "inventory_reservation_quantity_positive" CHECK ("inventory_reservation_items"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "inventory_reservations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"source_ref" varchar(160) NOT NULL,
	"status" varchar(16) DEFAULT 'active' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "inventory_reservation_status_valid" CHECK ("inventory_reservations"."status" IN ('active','released','expired','committed','review'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "inventory_reservation_store_id_unique" ON "inventory_reservations" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "inventory_balances" ADD CONSTRAINT "inventory_balances_store_id_variant_id_product_variants_store_id_id_fk" FOREIGN KEY ("store_id","variant_id") REFERENCES "public"."product_variants"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_store_id_variant_id_product_variants_store_id_id_fk" FOREIGN KEY ("store_id","variant_id") REFERENCES "public"."product_variants"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_store_id_reservation_id_inventory_reservations_store_id_id_fk" FOREIGN KEY ("store_id","reservation_id") REFERENCES "public"."inventory_reservations"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_reservation_items" ADD CONSTRAINT "inventory_reservation_items_store_id_reservation_id_inventory_reservations_store_id_id_fk" FOREIGN KEY ("store_id","reservation_id") REFERENCES "public"."inventory_reservations"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_reservation_items" ADD CONSTRAINT "inventory_reservation_items_store_id_variant_id_product_variants_store_id_id_fk" FOREIGN KEY ("store_id","variant_id") REFERENCES "public"."product_variants"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_reservations" ADD CONSTRAINT "inventory_reservations_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inventory_low_idx" ON "inventory_balances" USING btree ("store_id","physical");--> statement-breakpoint
CREATE INDEX "inventory_movement_variant_time_idx" ON "inventory_movements" USING btree ("store_id","variant_id","occurred_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "inventory_reservation_source_unique" ON "inventory_reservations" USING btree ("store_id","source_ref");--> statement-breakpoint
CREATE INDEX "inventory_reservation_expiry_idx" ON "inventory_reservations" USING btree ("status","expires_at");
