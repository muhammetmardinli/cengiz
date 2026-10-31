CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_kind" varchar(32) NOT NULL,
	"actor_ref" varchar(128),
	"action" varchar(100) NOT NULL,
	"entity_kind" varchar(64) NOT NULL,
	"entity_ref" varchar(128),
	"correlation_id" uuid
);
--> statement-breakpoint
CREATE TABLE "store_config_versions" (
	"store_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"public_settings" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "store_config_versions_store_id_version_pk" PRIMARY KEY("store_id","version"),
	CONSTRAINT "store_config_version_positive" CHECK ("store_config_versions"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "stores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(200) NOT NULL,
	"config_version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stores_config_version_positive" CHECK ("stores"."config_version" > 0)
);
--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_config_versions" ADD CONSTRAINT "store_config_versions_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_events_store_time_idx" ON "audit_events" USING btree ("store_id","occurred_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "stores_code_unique" ON "stores" USING btree ("code");