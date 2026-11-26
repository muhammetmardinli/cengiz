CREATE TABLE "commerce_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"aggregate_kind" varchar(32) NOT NULL,
	"aggregate_ref" uuid NOT NULL,
	"kind" varchar(64) NOT NULL,
	"dedupe_key" varchar(160) NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "commerce_outbox_status_valid" CHECK ("commerce_outbox"."status" IN ('pending','published','failed','review') AND "commerce_outbox"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "fulfillment_package_items" (
	"store_id" uuid NOT NULL,
	"package_id" uuid NOT NULL,
	"order_item_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "fulfillment_package_items_store_id_package_id_order_item_id_pk" PRIMARY KEY("store_id","package_id","order_item_id"),
	CONSTRAINT "fulfillment_package_item_quantity_valid" CHECK ("fulfillment_package_items"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "fulfillment_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"idempotency_key" varchar(160) NOT NULL,
	"status" varchar(24) DEFAULT 'draft' NOT NULL,
	"created_by" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fulfillment_package_status_valid" CHECK ("fulfillment_packages"."status" IN ('draft','ready','shipped','delivered','issue','cancelled'))
);
--> statement-breakpoint
CREATE TABLE "payment_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"provider" varchar(32) NOT NULL,
	"merchant_order_id" varchar(64) NOT NULL,
	"idempotency_key" varchar(160) NOT NULL,
	"status" varchar(24) DEFAULT 'created' NOT NULL,
	"currency" varchar(3) DEFAULT 'TRY' NOT NULL,
	"requested_amount_minor" bigint NOT NULL,
	"captured_amount_minor" bigint,
	"session_token" varchar(1024),
	"session_token_hash" varchar(64),
	"failure_code" varchar(64),
	"failure_message" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	CONSTRAINT "payment_attempt_status_valid" CHECK ("payment_attempts"."status" IN ('created','session_ready','pending','paid','failed','review')),
	CONSTRAINT "payment_attempt_amount_valid" CHECK ("payment_attempts"."currency" = 'TRY' AND "payment_attempts"."requested_amount_minor" >= 0 AND ("payment_attempts"."captured_amount_minor" IS NULL OR "payment_attempts"."captured_amount_minor" >= 0))
);
--> statement-breakpoint
CREATE TABLE "payment_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"attempt_id" uuid NOT NULL,
	"dedupe_hash" varchar(64) NOT NULL,
	"provider_status" varchar(16) NOT NULL,
	"total_amount_minor" bigint NOT NULL,
	"payment_amount_minor" bigint,
	"currency" varchar(8),
	"payment_type" varchar(16),
	"test_mode" boolean,
	"failed_reason_code" varchar(64),
	"failed_reason_message" varchar(500),
	"processing_status" varchar(16) DEFAULT 'received' NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	CONSTRAINT "payment_notification_status_valid" CHECK ("payment_notifications"."provider_status" IN ('success','failed') AND "payment_notifications"."processing_status" IN ('received','applied','duplicate','rejected','review') AND "payment_notifications"."total_amount_minor" >= 0 AND ("payment_notifications"."payment_amount_minor" IS NULL OR "payment_notifications"."payment_amount_minor" >= 0))
);
--> statement-breakpoint
CREATE TABLE "shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"package_id" uuid NOT NULL,
	"idempotency_key" varchar(160) NOT NULL,
	"method" varchar(16) NOT NULL,
	"provider" varchar(32) NOT NULL,
	"carrier" varchar(100) NOT NULL,
	"status" varchar(24) DEFAULT 'shipped' NOT NULL,
	"tracking_code" varchar(160),
	"tracking_url" varchar(2048),
	"tracking_verification" varchar(24) DEFAULT 'none' NOT NULL,
	"label_reference" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shipment_state_valid" CHECK ("shipments"."method" IN ('manual','provider') AND "shipments"."status" IN ('shipped','delivered','issue','cancelled','review') AND "shipments"."tracking_verification" IN ('none','operator','provider'))
);
--> statement-breakpoint
ALTER TABLE "orders" DROP CONSTRAINT "orders_states_valid";--> statement-breakpoint
CREATE UNIQUE INDEX "fulfillment_packages_store_id_unique" ON "fulfillment_packages" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_attempts_store_id_unique" ON "payment_attempts" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "commerce_outbox" ADD CONSTRAINT "commerce_outbox_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fulfillment_package_items" ADD CONSTRAINT "fulfillment_package_items_store_id_package_id_fulfillment_packages_store_id_id_fk" FOREIGN KEY ("store_id","package_id") REFERENCES "public"."fulfillment_packages"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fulfillment_package_items" ADD CONSTRAINT "fulfillment_package_items_store_id_order_item_id_order_items_store_id_id_fk" FOREIGN KEY ("store_id","order_item_id") REFERENCES "public"."order_items"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fulfillment_packages" ADD CONSTRAINT "fulfillment_packages_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_notifications" ADD CONSTRAINT "payment_notifications_store_id_attempt_id_payment_attempts_store_id_id_fk" FOREIGN KEY ("store_id","attempt_id") REFERENCES "public"."payment_attempts"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_store_id_package_id_fulfillment_packages_store_id_id_fk" FOREIGN KEY ("store_id","package_id") REFERENCES "public"."fulfillment_packages"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "commerce_outbox_dedupe_unique" ON "commerce_outbox" USING btree ("store_id","dedupe_key");--> statement-breakpoint
CREATE INDEX "commerce_outbox_status_idx" ON "commerce_outbox" USING btree ("store_id","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "fulfillment_packages_idempotency_unique" ON "fulfillment_packages" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "fulfillment_packages_order_idx" ON "fulfillment_packages" USING btree ("store_id","order_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_attempts_merchant_order_unique" ON "payment_attempts" USING btree ("merchant_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_attempts_idempotency_unique" ON "payment_attempts" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "payment_attempts_order_idx" ON "payment_attempts" USING btree ("store_id","order_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_notifications_dedupe_unique" ON "payment_notifications" USING btree ("store_id","dedupe_hash");--> statement-breakpoint
CREATE INDEX "payment_notifications_attempt_idx" ON "payment_notifications" USING btree ("store_id","attempt_id","received_at");--> statement-breakpoint
CREATE UNIQUE INDEX "shipments_store_id_unique" ON "shipments" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "shipments_package_unique" ON "shipments" USING btree ("store_id","package_id");--> statement-breakpoint
CREATE UNIQUE INDEX "shipments_idempotency_unique" ON "shipments" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "shipments_status_idx" ON "shipments" USING btree ("store_id","status","created_at");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_states_valid" CHECK ("orders"."status" IN ('pending','confirmed','cancelled') AND "orders"."payment_status" IN ('pending','paid','failed','review','refunded') AND "orders"."fulfillment_status" IN ('unfulfilled','preparing','fulfilled','cancelled') AND "orders"."shipping_status" IN ('pending','partially_shipped','shipped','delivered','issue','returned') AND "orders"."refund_status" IN ('none','partial','full'));
