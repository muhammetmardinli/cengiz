CREATE TABLE "checkout_text_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"checkout_ref" varchar(160) NOT NULL,
	"document_key" varchar(160) NOT NULL,
	"revision_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"rendered_text" text NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consent_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"subject_ref" varchar(160) NOT NULL,
	"checkout_ref" varchar(160),
	"purpose" varchar(32) NOT NULL,
	"channel" varchar(16) NOT NULL,
	"decision" varchar(16) NOT NULL,
	"document_revision_id" uuid,
	"evidence_ref" varchar(160) NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "consent_purpose_valid" CHECK ("consent_decisions"."purpose" IN ('disclosure','contract','marketing','analytics','cookies')),
	CONSTRAINT "consent_channel_valid" CHECK ("consent_decisions"."channel" IN ('web','email','sms')),
	CONSTRAINT "consent_decision_valid" CHECK ("consent_decisions"."decision" IN ('accepted','rejected','withdrawn','seen'))
);
--> statement-breakpoint
CREATE TABLE "content_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"kind" varchar(16) NOT NULL,
	"key" varchar(160) NOT NULL,
	"title" varchar(200) NOT NULL,
	"draft" text DEFAULT '' NOT NULL,
	"draft_version" integer DEFAULT 1 NOT NULL,
	"published_revision_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_documents_kind_valid" CHECK ("content_documents"."kind" IN ('page','legal')),
	CONSTRAINT "content_documents_draft_version_positive" CHECK ("content_documents"."draft_version" > 0)
);
--> statement-breakpoint
CREATE TABLE "content_navigation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"label" varchar(100) NOT NULL,
	"document_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	CONSTRAINT "content_navigation_position_valid" CHECK ("content_navigation"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "content_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"title" varchar(200) NOT NULL,
	"body" text NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"reviewed_at" timestamp with time zone NOT NULL,
	"reviewed_by" text NOT NULL,
	"effective_at" timestamp with time zone NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_by" text NOT NULL,
	CONSTRAINT "content_revisions_version_positive" CHECK ("content_revisions"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "privacy_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"subject_ref" varchar(160) NOT NULL,
	"request_ref" varchar(160) NOT NULL,
	"status" varchar(16) DEFAULT 'received' NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "privacy_request_status_valid" CHECK ("privacy_requests"."status" IN ('received','reviewing','resolved'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "content_documents_store_id_unique" ON "content_documents" USING btree ("store_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "content_revisions_store_id_unique" ON "content_revisions" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "checkout_text_snapshots" ADD CONSTRAINT "checkout_text_snapshots_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_text_snapshots" ADD CONSTRAINT "checkout_text_snapshots_store_id_revision_id_content_revisions_store_id_id_fk" FOREIGN KEY ("store_id","revision_id") REFERENCES "public"."content_revisions"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_decisions" ADD CONSTRAINT "consent_decisions_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_decisions" ADD CONSTRAINT "consent_decisions_store_id_document_revision_id_content_revisions_store_id_id_fk" FOREIGN KEY ("store_id","document_revision_id") REFERENCES "public"."content_revisions"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_documents" ADD CONSTRAINT "content_documents_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_navigation" ADD CONSTRAINT "content_navigation_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_navigation" ADD CONSTRAINT "content_navigation_store_id_document_id_content_documents_store_id_id_fk" FOREIGN KEY ("store_id","document_id") REFERENCES "public"."content_documents"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_store_id_document_id_content_documents_store_id_id_fk" FOREIGN KEY ("store_id","document_id") REFERENCES "public"."content_documents"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_text_snapshot_ref_unique" ON "checkout_text_snapshots" USING btree ("store_id","checkout_ref","document_key");--> statement-breakpoint
CREATE INDEX "consent_subject_time_idx" ON "consent_decisions" USING btree ("store_id","subject_ref","occurred_at");--> statement-breakpoint
CREATE INDEX "consent_checkout_idx" ON "consent_decisions" USING btree ("store_id","checkout_ref");--> statement-breakpoint
CREATE UNIQUE INDEX "content_documents_key_unique" ON "content_documents" USING btree ("store_id","kind","key");--> statement-breakpoint
CREATE UNIQUE INDEX "content_navigation_position_unique" ON "content_navigation" USING btree ("store_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "content_revisions_version_unique" ON "content_revisions" USING btree ("store_id","document_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "privacy_request_ref_unique" ON "privacy_requests" USING btree ("store_id","request_ref");--> statement-breakpoint
CREATE INDEX "privacy_subject_idx" ON "privacy_requests" USING btree ("store_id","subject_ref");
