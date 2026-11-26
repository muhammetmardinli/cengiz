CREATE TABLE "promotion_assignments" (
	"store_id" uuid NOT NULL,
	"promotion_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promotion_assignments_store_id_promotion_id_customer_id_pk" PRIMARY KEY("store_id","promotion_id","customer_id")
);
--> statement-breakpoint
CREATE TABLE "promotion_reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"promotion_id" uuid NOT NULL,
	"customer_id" uuid,
	"source_ref" varchar(160) NOT NULL,
	"status" varchar(16) DEFAULT 'active' NOT NULL,
	"rule_version" integer NOT NULL,
	"snapshot" jsonb NOT NULL,
	"discount_minor" bigint NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "promotion_reservation_status_valid" CHECK ("promotion_reservations"."status" IN ('active','committed','released','expired')),
	CONSTRAINT "promotion_reservation_amount_valid" CHECK ("promotion_reservations"."discount_minor" >= 0)
);
--> statement-breakpoint
CREATE TABLE "promotion_usage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"kind" varchar(16) NOT NULL,
	"reason" varchar(240),
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promotion_usage_kind_valid" CHECK ("promotion_usage_events"."kind" IN ('held','committed','released','expired','refund'))
);
--> statement-breakpoint
CREATE TABLE "promotions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(160) NOT NULL,
	"code" varchar(64),
	"kind" varchar(16) NOT NULL,
	"status" varchar(16) DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"rule" jsonb NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promotion_kind_valid" CHECK ("promotions"."kind" IN ('code','automatic')),
	CONSTRAINT "promotion_status_valid" CHECK ("promotions"."status" IN ('draft','active','paused')),
	CONSTRAINT "promotion_version_valid" CHECK ("promotions"."version" > 0),
	CONSTRAINT "promotion_time_valid" CHECK ("promotions"."ends_at" IS NULL OR "promotions"."ends_at" > "promotions"."starts_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "promotion_store_id_unique" ON "promotions" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "promotion_reservation_store_id_unique" ON "promotion_reservations" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "promotion_assignments" ADD CONSTRAINT "promotion_assignments_store_id_promotion_id_promotions_store_id_id_fk" FOREIGN KEY ("store_id","promotion_id") REFERENCES "public"."promotions"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_assignments" ADD CONSTRAINT "promotion_assignments_store_id_customer_id_customer_profiles_store_id_id_fk" FOREIGN KEY ("store_id","customer_id") REFERENCES "public"."customer_profiles"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_reservations" ADD CONSTRAINT "promotion_reservations_store_id_promotion_id_promotions_store_id_id_fk" FOREIGN KEY ("store_id","promotion_id") REFERENCES "public"."promotions"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_reservations" ADD CONSTRAINT "promotion_reservations_store_id_customer_id_customer_profiles_store_id_id_fk" FOREIGN KEY ("store_id","customer_id") REFERENCES "public"."customer_profiles"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_usage_events" ADD CONSTRAINT "promotion_usage_events_store_id_reservation_id_promotion_reservations_store_id_id_fk" FOREIGN KEY ("store_id","reservation_id") REFERENCES "public"."promotion_reservations"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "promotion_reservation_source_unique" ON "promotion_reservations" USING btree ("store_id","source_ref","promotion_id");--> statement-breakpoint
CREATE INDEX "promotion_reservation_limit_idx" ON "promotion_reservations" USING btree ("store_id","promotion_id","status","expires_at");--> statement-breakpoint
CREATE INDEX "promotion_usage_history_idx" ON "promotion_usage_events" USING btree ("store_id","reservation_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "promotion_store_code_unique" ON "promotions" USING btree ("store_id","code") WHERE "promotions"."code" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "promotion_store_status_idx" ON "promotions" USING btree ("store_id","status","starts_at");
