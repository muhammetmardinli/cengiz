DROP INDEX "carts_guest_token_unique";--> statement-breakpoint
ALTER TABLE "cart_items" ADD COLUMN "seen_price_minor" bigint;--> statement-breakpoint
ALTER TABLE "carts" ADD COLUMN "coupon_code" varchar(64) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "carts" ADD COLUMN "notice" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "carts" ADD COLUMN "recovery_order_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "carts_guest_token_unique" ON "carts" USING btree ("store_id","guest_token_hash") WHERE "carts"."guest_token_hash" IS NOT NULL AND "carts"."status" = 'active';