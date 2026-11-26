CREATE TABLE "financial_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid,
	"refund_id" uuid,
	"idempotency_key" varchar(160) NOT NULL,
	"kind" varchar(24) NOT NULL,
	"status" varchar(16) DEFAULT 'confirmed' NOT NULL,
	"source" varchar(32) NOT NULL,
	"source_reference" varchar(200),
	"currency" varchar(3) DEFAULT 'TRY' NOT NULL,
	"amount_minor" bigint NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "financial_entry_valid" CHECK ("financial_entries"."kind" IN ('capture','refund','commission','payout','bank_transfer') AND "financial_entries"."status" IN ('pending','confirmed','unknown','failed') AND "financial_entries"."currency" = 'TRY' AND "financial_entries"."amount_minor" >= 0)
);
--> statement-breakpoint
CREATE TABLE "invoice_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"refund_id" uuid,
	"idempotency_key" varchar(160) NOT NULL,
	"document_type" varchar(24) NOT NULL,
	"status" varchar(24) DEFAULT 'external_process' NOT NULL,
	"process" varchar(32) DEFAULT 'manual_external_unverified' NOT NULL,
	"document_number" varchar(100),
	"document_date" timestamp with time zone,
	"external_reference" varchar(200),
	"file_reference" jsonb,
	"currency" varchar(3) DEFAULT 'TRY' NOT NULL,
	"total_minor" bigint NOT NULL,
	"tax_minor" bigint NOT NULL,
	"created_by" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"issued_at" timestamp with time zone,
	CONSTRAINT "invoice_document_valid" CHECK ("invoice_documents"."document_type" IN ('invoice','credit_note','cancellation') AND "invoice_documents"."status" IN ('preparing','external_process','issued','cancelled','error') AND "invoice_documents"."process" IN ('manual_external_unverified','manual_external_approved','provider') AND "invoice_documents"."currency" = 'TRY' AND "invoice_documents"."total_minor" >= 0 AND "invoice_documents"."tax_minor" >= 0 AND "invoice_documents"."tax_minor" <= "invoice_documents"."total_minor")
);
--> statement-breakpoint
CREATE TABLE "reconciliation_cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid,
	"idempotency_key" varchar(160) NOT NULL,
	"status" varchar(16) DEFAULT 'open' NOT NULL,
	"expected_amount_minor" bigint,
	"observed_amount_minor" bigint,
	"reason" varchar(500),
	"resolution" varchar(1000),
	"opened_by" varchar(128) NOT NULL,
	"resolved_by" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "reconciliation_case_valid" CHECK ("reconciliation_cases"."status" IN ('open','resolved') AND ("reconciliation_cases"."expected_amount_minor" IS NULL OR "reconciliation_cases"."expected_amount_minor" >= 0) AND ("reconciliation_cases"."observed_amount_minor" IS NULL OR "reconciliation_cases"."observed_amount_minor" >= 0))
);
--> statement-breakpoint
CREATE TABLE "refund_request_items" (
	"store_id" uuid NOT NULL,
	"refund_id" uuid NOT NULL,
	"order_item_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"unit_indexes" jsonb NOT NULL,
	"amount_minor" bigint NOT NULL,
	"tax_minor" bigint NOT NULL,
	"allocation_snapshot" jsonb NOT NULL,
	CONSTRAINT "refund_request_items_store_id_refund_id_order_item_id_pk" PRIMARY KEY("store_id","refund_id","order_item_id"),
	CONSTRAINT "refund_request_item_valid" CHECK ("refund_request_items"."quantity" > 0 AND "refund_request_items"."amount_minor" > 0 AND "refund_request_items"."tax_minor" >= 0)
);
--> statement-breakpoint
CREATE TABLE "refund_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"return_id" uuid,
	"idempotency_key" varchar(160) NOT NULL,
	"status" varchar(24) DEFAULT 'pending_external' NOT NULL,
	"process" varchar(24) DEFAULT 'manual_external' NOT NULL,
	"provider_reference" varchar(200),
	"reason" varchar(500) NOT NULL,
	"currency" varchar(3) DEFAULT 'TRY' NOT NULL,
	"requested_amount_minor" bigint NOT NULL,
	"refunded_amount_minor" bigint,
	"requested_by" varchar(128) NOT NULL,
	"resolved_by" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "refund_request_valid" CHECK ("refund_requests"."status" IN ('pending_external','processing','review','succeeded','failed','cancelled') AND "refund_requests"."process" IN ('manual_external','provider') AND "refund_requests"."currency" = 'TRY' AND "refund_requests"."requested_amount_minor" > 0 AND ("refund_requests"."refunded_amount_minor" IS NULL OR "refund_requests"."refunded_amount_minor" >= 0))
);
--> statement-breakpoint
CREATE TABLE "return_request_items" (
	"store_id" uuid NOT NULL,
	"return_id" uuid NOT NULL,
	"order_item_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"stock_decision" varchar(16) DEFAULT 'pending' NOT NULL,
	"stock_applied_at" timestamp with time zone,
	CONSTRAINT "return_request_items_store_id_return_id_order_item_id_pk" PRIMARY KEY("store_id","return_id","order_item_id"),
	CONSTRAINT "return_request_item_valid" CHECK ("return_request_items"."quantity" > 0 AND "return_request_items"."status" IN ('pending','accepted','rejected') AND "return_request_items"."stock_decision" IN ('pending','restock','quarantine','no_stock'))
);
--> statement-breakpoint
CREATE TABLE "return_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"idempotency_key" varchar(160) NOT NULL,
	"status" varchar(24) DEFAULT 'requested' NOT NULL,
	"reason" varchar(500) NOT NULL,
	"resolution" varchar(500),
	"created_by" varchar(128) NOT NULL,
	"reviewed_by" varchar(128),
	"received_by" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"received_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "return_request_status_valid" CHECK ("return_requests"."status" IN ('requested','reviewing','waiting_item','received','accepted','rejected','cancelled'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "financial_entries_store_id_unique" ON "financial_entries" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "invoice_documents_store_id_unique" ON "invoice_documents" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "refund_requests_store_id_unique" ON "refund_requests" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "return_requests_store_id_unique" ON "return_requests" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "financial_entries" ADD CONSTRAINT "financial_entries_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_entries" ADD CONSTRAINT "financial_entries_store_id_refund_id_refund_requests_store_id_id_fk" FOREIGN KEY ("store_id","refund_id") REFERENCES "public"."refund_requests"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_documents" ADD CONSTRAINT "invoice_documents_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_documents" ADD CONSTRAINT "invoice_documents_store_id_refund_id_refund_requests_store_id_id_fk" FOREIGN KEY ("store_id","refund_id") REFERENCES "public"."refund_requests"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_cases" ADD CONSTRAINT "reconciliation_cases_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_request_items" ADD CONSTRAINT "refund_request_items_store_id_refund_id_refund_requests_store_id_id_fk" FOREIGN KEY ("store_id","refund_id") REFERENCES "public"."refund_requests"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_request_items" ADD CONSTRAINT "refund_request_items_store_id_order_item_id_order_items_store_id_id_fk" FOREIGN KEY ("store_id","order_item_id") REFERENCES "public"."order_items"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_store_id_return_id_return_requests_store_id_id_fk" FOREIGN KEY ("store_id","return_id") REFERENCES "public"."return_requests"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "return_request_items" ADD CONSTRAINT "return_request_items_store_id_return_id_return_requests_store_id_id_fk" FOREIGN KEY ("store_id","return_id") REFERENCES "public"."return_requests"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "return_request_items" ADD CONSTRAINT "return_request_items_store_id_order_item_id_order_items_store_id_id_fk" FOREIGN KEY ("store_id","order_item_id") REFERENCES "public"."order_items"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "financial_entries_idempotency_unique" ON "financial_entries" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "financial_entries_order_idx" ON "financial_entries" USING btree ("store_id","order_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "invoice_documents_idempotency_unique" ON "invoice_documents" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "invoice_documents_order_idx" ON "invoice_documents" USING btree ("store_id","order_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "reconciliation_cases_idempotency_unique" ON "reconciliation_cases" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "reconciliation_cases_status_idx" ON "reconciliation_cases" USING btree ("store_id","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "refund_requests_idempotency_unique" ON "refund_requests" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "refund_requests_order_idx" ON "refund_requests" USING btree ("store_id","order_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "return_requests_idempotency_unique" ON "return_requests" USING btree ("store_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "return_requests_order_idx" ON "return_requests" USING btree ("store_id","order_id","created_at");
