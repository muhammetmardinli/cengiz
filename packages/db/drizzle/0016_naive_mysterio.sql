CREATE TABLE "checkout_intents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"cart_id" uuid NOT NULL,
	"quote_id" uuid NOT NULL,
	"idempotency_key" varchar(160) NOT NULL,
	"status" varchar(16) DEFAULT 'started' NOT NULL,
	"snapshot" jsonb NOT NULL,
	"stock_reservation_id" uuid,
	"promotion_source_ref" varchar(160),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "checkout_intent_status_valid" CHECK ("checkout_intents"."status" IN ('started','reserved','failed','converted'))
);
--> statement-breakpoint
ALTER TABLE "checkout_intents" ADD CONSTRAINT "checkout_intents_cart_id_carts_id_fk" FOREIGN KEY ("cart_id") REFERENCES "public"."carts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_intents" ADD CONSTRAINT "checkout_intents_quote_id_checkout_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."checkout_quotes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_intent_store_id_unique" ON "checkout_intents" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_intent_idempotency_unique" ON "checkout_intents" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "checkout_intent_quote_idx" ON "checkout_intents" USING btree ("store_id","quote_id");