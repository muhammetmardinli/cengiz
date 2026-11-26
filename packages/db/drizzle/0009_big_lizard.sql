CREATE TABLE "catalog_transfer_items" (
	"store_id" uuid NOT NULL,
	"job_id" uuid NOT NULL,
	"group_key" varchar(160) NOT NULL,
	"product_id" uuid NOT NULL,
	"state" varchar(16) DEFAULT 'pending' NOT NULL,
	"first_line" integer NOT NULL,
	"error_code" varchar(64),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_transfer_items_store_id_job_id_group_key_pk" PRIMARY KEY("store_id","job_id","group_key"),
	CONSTRAINT "catalog_transfer_item_state_valid" CHECK ("catalog_transfer_items"."state" IN ('pending','complete','failed'))
);
--> statement-breakpoint
CREATE TABLE "catalog_transfer_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"kind" varchar(16) NOT NULL,
	"fingerprint" varchar(64) NOT NULL,
	"state" varchar(16) DEFAULT 'pending' NOT NULL,
	"result" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"file_reference" jsonb,
	"token_hash" varchar(64),
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_transfer_kind_valid" CHECK ("catalog_transfer_jobs"."kind" IN ('import','export')),
	CONSTRAINT "catalog_transfer_state_valid" CHECK ("catalog_transfer_jobs"."state" IN ('pending','running','complete','failed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_transfer_store_id_unique" ON "catalog_transfer_jobs" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "catalog_transfer_items" ADD CONSTRAINT "catalog_transfer_items_store_id_job_id_catalog_transfer_jobs_store_id_id_fk" FOREIGN KEY ("store_id","job_id") REFERENCES "public"."catalog_transfer_jobs"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_transfer_jobs" ADD CONSTRAINT "catalog_transfer_jobs_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_transfer_fingerprint_unique" ON "catalog_transfer_jobs" USING btree ("store_id","kind","fingerprint");--> statement-breakpoint
CREATE INDEX "catalog_transfer_store_time_idx" ON "catalog_transfer_jobs" USING btree ("store_id","created_at");
