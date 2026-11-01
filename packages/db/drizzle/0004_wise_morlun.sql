CREATE TABLE "store_connections" (
	"store_id" uuid NOT NULL,
	"kind" varchar(16) NOT NULL,
	"version" integer NOT NULL,
	"provider" varchar(32) NOT NULL,
	"mode" varchar(8) NOT NULL,
	"public_config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"secret_envelope" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "store_connections_store_id_kind_pk" PRIMARY KEY("store_id","kind"),
	CONSTRAINT "connection_version_positive" CHECK ("store_connections"."version" > 0),
	CONSTRAINT "connection_kind_valid" CHECK ("store_connections"."kind" IN ('email', 'payment', 'shipping')),
	CONSTRAINT "connection_mode_valid" CHECK ("store_connections"."mode" IN ('local', 'test', 'live'))
);
--> statement-breakpoint
CREATE TABLE "store_logos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"reference" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "store_config_versions" ADD COLUMN "private_settings" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "store_connections" ADD CONSTRAINT "store_connections_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_logos" ADD CONSTRAINT "store_logos_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "store_logos_store_time_idx" ON "store_logos" USING btree ("store_id","created_at");