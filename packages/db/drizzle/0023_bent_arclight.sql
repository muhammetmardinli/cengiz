CREATE TABLE "transaction_mail_events" (
	"order_event_id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"mail_event_id" uuid,
	"status" varchar(16) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transaction_mail_status_valid" CHECK ("transaction_mail_events"."status" IN ('queued','skipped'))
);
--> statement-breakpoint
ALTER TABLE "transaction_mail_events" ADD CONSTRAINT "transaction_mail_events_order_event_id_order_events_id_fk" FOREIGN KEY ("order_event_id") REFERENCES "public"."order_events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_mail_events" ADD CONSTRAINT "transaction_mail_events_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaction_mail_events_store_idx" ON "transaction_mail_events" USING btree ("store_id","created_at");
--> statement-breakpoint
INSERT INTO "transaction_mail_events" ("order_event_id", "store_id", "status") SELECT "id", "store_id", 'skipped' FROM "order_events";
