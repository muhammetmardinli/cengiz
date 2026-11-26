ALTER TABLE "orders" ALTER COLUMN "shipping_status" SET DATA TYPE varchar(24);--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "shipping_status" SET DEFAULT 'pending';