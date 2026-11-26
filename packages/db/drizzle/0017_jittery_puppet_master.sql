CREATE TABLE "order_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"kind" varchar(64) NOT NULL,
	"actor_kind" varchar(16) NOT NULL,
	"actor_ref" varchar(128),
	"detail" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"title_snapshot" varchar(200) NOT NULL,
	"sku_snapshot" varchar(64) NOT NULL,
	"line_snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"checkout_intent_id" uuid NOT NULL,
	"cart_id" uuid NOT NULL,
	"customer_id" uuid,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"payment_status" varchar(16) DEFAULT 'pending' NOT NULL,
	"fulfillment_status" varchar(16) DEFAULT 'unfulfilled' NOT NULL,
	"shipping_status" varchar(16) DEFAULT 'pending' NOT NULL,
	"refund_status" varchar(16) DEFAULT 'none' NOT NULL,
	"currency" varchar(3) DEFAULT 'TRY' NOT NULL,
	"payable_minor" bigint NOT NULL,
	"address_snapshot" jsonb NOT NULL,
	"quote_snapshot" jsonb NOT NULL,
	"consent_snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "orders_store_id_unique" ON "orders" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "order_events" ADD CONSTRAINT "order_events_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_store_id_checkout_intent_id_checkout_intents_store_id_id_fk" FOREIGN KEY ("store_id","checkout_intent_id") REFERENCES "public"."checkout_intents"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_store_id_cart_id_carts_store_id_id_fk" FOREIGN KEY ("store_id","cart_id") REFERENCES "public"."carts"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_store_id_customer_id_customer_profiles_store_id_id_fk" FOREIGN KEY ("store_id","customer_id") REFERENCES "public"."customer_profiles"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_events_order_time_idx" ON "order_events" USING btree ("store_id","order_id","occurred_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "order_items_store_id_unique" ON "order_items" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "order_items_variant_unique" ON "order_items" USING btree ("store_id","order_id","variant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_checkout_intent_unique" ON "orders" USING btree ("store_id","checkout_intent_id");--> statement-breakpoint
CREATE INDEX "orders_store_created_idx" ON "orders" USING btree ("store_id","created_at","id");