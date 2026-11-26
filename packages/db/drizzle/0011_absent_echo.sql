CREATE TABLE "customer_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"label" varchar(80) NOT NULL,
	"recipient" varchar(160) NOT NULL,
	"phone" varchar(32) DEFAULT '' NOT NULL,
	"country" varchar(2) DEFAULT 'TR' NOT NULL,
	"province" varchar(100) NOT NULL,
	"district" varchar(100) NOT NULL,
	"line1" varchar(300) NOT NULL,
	"line2" varchar(300) DEFAULT '' NOT NULL,
	"postal_code" varchar(20) DEFAULT '' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customer_address_country_valid" CHECK ("customer_addresses"."country" = 'TR')
);
--> statement-breakpoint
CREATE TABLE "customer_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"user_id" text,
	"kind" varchar(16) NOT NULL,
	"name" varchar(160) NOT NULL,
	"email" varchar(254) NOT NULL,
	"membership_activated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customer_profile_kind_valid" CHECK ("customer_profiles"."kind" IN ('guest','member')),
	CONSTRAINT "customer_profile_identity_valid" CHECK (("customer_profiles"."kind" = 'guest' AND "customer_profiles"."user_id" IS NULL AND "customer_profiles"."membership_activated_at" IS NULL) OR ("customer_profiles"."kind" = 'member' AND "customer_profiles"."user_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "guest_ownership_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"claimed_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "customer_profiles_store_id_unique" ON "customer_profiles" USING btree ("store_id","id");--> statement-breakpoint
ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_store_id_profile_id_customer_profiles_store_id_id_fk" FOREIGN KEY ("store_id","profile_id") REFERENCES "public"."customer_profiles"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_profiles" ADD CONSTRAINT "customer_profiles_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_profiles" ADD CONSTRAINT "customer_profiles_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_ownership_claims" ADD CONSTRAINT "guest_ownership_claims_claimed_by_user_id_auth_user_id_fk" FOREIGN KEY ("claimed_by_user_id") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_ownership_claims" ADD CONSTRAINT "guest_ownership_claims_store_id_profile_id_customer_profiles_store_id_id_fk" FOREIGN KEY ("store_id","profile_id") REFERENCES "public"."customer_profiles"("store_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "customer_addresses_store_id_unique" ON "customer_addresses" USING btree ("store_id","id");--> statement-breakpoint
CREATE INDEX "customer_addresses_profile_idx" ON "customer_addresses" USING btree ("store_id","profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "customer_profiles_store_user_unique" ON "customer_profiles" USING btree ("store_id","user_id");--> statement-breakpoint
CREATE INDEX "customer_profiles_store_created_idx" ON "customer_profiles" USING btree ("store_id","created_at","id");--> statement-breakpoint
CREATE INDEX "customer_profiles_store_email_idx" ON "customer_profiles" USING btree ("store_id","email");--> statement-breakpoint
CREATE UNIQUE INDEX "guest_claim_token_unique" ON "guest_ownership_claims" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "guest_claim_profile_idx" ON "guest_ownership_claims" USING btree ("store_id","profile_id");
