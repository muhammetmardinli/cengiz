CREATE TABLE "integration_effects" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"provider_id" varchar(64) NOT NULL,
	"receipt" text NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "integration_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"correlation_id" uuid NOT NULL,
	"kind" varchar(48) NOT NULL,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error_code" varchar(64),
	"last_attempt_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "integration_outbox_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "outbox_status_valid" CHECK ("integration_outbox"."status" IN ('pending', 'processing', 'delivered', 'failed', 'review')),
	CONSTRAINT "outbox_attempts_valid" CHECK ("integration_outbox"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "integration_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"kind" varchar(48) NOT NULL,
	"dedupe_hash" text NOT NULL,
	"payload_hash" text NOT NULL,
	"envelope" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "integration_effects" ADD CONSTRAINT "integration_effects_event_id_integration_outbox_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."integration_outbox"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "integration_outbox" ADD CONSTRAINT "integration_outbox_request_id_integration_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."integration_requests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "integration_outbox" ADD CONSTRAINT "integration_outbox_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "integration_requests" ADD CONSTRAINT "integration_requests_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "outbox_store_status_created_idx" ON "integration_outbox" USING btree ("store_id","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "integration_request_dedupe_unique" ON "integration_requests" USING btree ("store_id","kind","dedupe_hash");