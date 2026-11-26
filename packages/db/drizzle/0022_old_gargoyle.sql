CREATE TABLE "admin_notification_reads" (
	"store_id" uuid NOT NULL,
	"staff_email" varchar(254) NOT NULL,
	"source_kind" varchar(32) NOT NULL,
	"source_id" uuid NOT NULL,
	"read_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_notification_reads_store_id_staff_email_source_kind_source_id_pk" PRIMARY KEY("store_id","staff_email","source_kind","source_id")
);
--> statement-breakpoint
CREATE TABLE "support_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"ticket_id" uuid NOT NULL,
	"kind" varchar(16) NOT NULL,
	"body" text NOT NULL,
	"author_ref" varchar(128) NOT NULL,
	"mail_event_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_message_kind_valid" CHECK ("support_messages"."kind" IN ('customer','reply','note')),
	CONSTRAINT "support_message_body_valid" CHECK (length("support_messages"."body") BETWEEN 1 AND 5000)
);
--> statement-breakpoint
CREATE TABLE "support_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"profile_id" uuid,
	"order_id" uuid,
	"subject" varchar(160) NOT NULL,
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"created_by" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_ticket_status_valid" CHECK ("support_tickets"."status" IN ('open','waiting','answered','resolved'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "support_tickets_store_id_unique" ON "support_tickets" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "admin_notification_reads" ADD CONSTRAINT "admin_notification_reads_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_messages" ADD CONSTRAINT "support_messages_store_id_ticket_id_support_tickets_store_id_id_fk" FOREIGN KEY ("store_id","ticket_id") REFERENCES "public"."support_tickets"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_store_id_profile_id_customer_profiles_store_id_id_fk" FOREIGN KEY ("store_id","profile_id") REFERENCES "public"."customer_profiles"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_store_id_order_id_orders_store_id_id_fk" FOREIGN KEY ("store_id","order_id") REFERENCES "public"."orders"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "support_messages_ticket_idx" ON "support_messages" USING btree ("store_id","ticket_id","created_at");--> statement-breakpoint
CREATE INDEX "support_tickets_store_status_idx" ON "support_tickets" USING btree ("store_id","status","updated_at");
