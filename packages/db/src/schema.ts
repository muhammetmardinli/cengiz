import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  text,
  bigint,
  boolean,
  foreignKey,
} from "drizzle-orm/pg-core";
import { user, session } from "./auth-schema";
export * from "./auth-schema";

export const stores = pgTable(
  "stores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 64 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    configVersion: integer("config_version").default(1).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("stores_code_unique").on(table.code),
    check("stores_config_version_positive", sql`${table.configVersion} > 0`),
  ],
);

export const storeConfigVersions = pgTable(
  "store_config_versions",
  {
    storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    publicSettings: jsonb("public_settings").$type<Record<string, unknown>>().notNull(),
    privateSettings: jsonb("private_settings").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.storeId, table.version] }),
    check("store_config_version_positive", sql`${table.version} > 0`),
  ],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "restrict" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
    actorKind: varchar("actor_kind", { length: 32 }).notNull(),
    actorRef: varchar("actor_ref", { length: 128 }),
    action: varchar("action", { length: 100 }).notNull(),
    entityKind: varchar("entity_kind", { length: 64 }).notNull(),
    entityRef: varchar("entity_ref", { length: 128 }),
    correlationId: uuid("correlation_id"),
    outcome: varchar("outcome", { length: 16 }).default("success").notNull(),
    summary: jsonb("summary").$type<Record<string, string>>().default({}).notNull(),
  },
  (table) => [index("audit_events_store_time_idx").on(table.storeId, table.occurredAt, table.id)],
);

// IP-14: published revisions and checkout evidence are append-only. The mutable
// head stores only the current draft and pointers to immutable revisions.
export const contentDocuments = pgTable("content_documents", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  kind: varchar("kind", { length: 16 }).notNull(), key: varchar("key", { length: 160 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(), draft: text("draft").default("").notNull(),
  seoTitle: varchar("seo_title",{length:70}).default("").notNull(), seoDescription: varchar("seo_description",{length:160}).default("").notNull(),
  publicationEnabled: boolean("publication_enabled").default(true).notNull(), footerVisible: boolean("footer_visible").default(false).notNull(), checkoutVisible: boolean("checkout_visible").default(true).notNull(), displayPosition: integer("display_position").default(0).notNull(), linkLabel: varchar("link_label", {length: 100}).default("").notNull(),
  draftVersion: integer("draft_version").default(1).notNull(), publishedRevisionId: uuid("published_revision_id"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("content_documents_store_id_unique").on(t.storeId, t.id), uniqueIndex("content_documents_key_unique").on(t.storeId, t.kind, t.key), check("content_documents_kind_valid", sql`${t.kind} IN ('page','legal')`), check("content_documents_draft_version_positive", sql`${t.draftVersion} > 0`)]);
export const contentRevisions = pgTable("content_revisions", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), documentId: uuid("document_id").notNull(),
  version: integer("version").notNull(), title: varchar("title", { length: 200 }).notNull(), body: text("body").notNull(),
  seoTitle: varchar("seo_title",{length:70}).default("").notNull(), seoDescription: varchar("seo_description",{length:160}).default("").notNull(),
  sha256: varchar("sha256", { length: 64 }).notNull(), reviewedAt: timestamp("reviewed_at", { withTimezone: true }).notNull(),
  reviewedBy: text("reviewed_by").notNull(), effectiveAt: timestamp("effective_at", { withTimezone: true }).notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(), publishedBy: text("published_by").notNull(),
}, (t) => [uniqueIndex("content_revisions_store_id_unique").on(t.storeId, t.id), uniqueIndex("content_revisions_version_unique").on(t.storeId, t.documentId, t.version), foreignKey({ columns: [t.storeId, t.documentId], foreignColumns: [contentDocuments.storeId, contentDocuments.id] }), check("content_revisions_version_positive", sql`${t.version} > 0`)]);
export const contentNavigation = pgTable("content_navigation", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  label: varchar("label", { length: 100 }).notNull(), documentId: uuid("document_id").notNull(),
  position: integer("position").notNull(), published: boolean("published").default(false).notNull(),
}, (t) => [uniqueIndex("content_navigation_position_unique").on(t.storeId, t.position), foreignKey({ columns: [t.storeId, t.documentId], foreignColumns: [contentDocuments.storeId, contentDocuments.id] }), check("content_navigation_position_valid", sql`${t.position} >= 0`)]);
export const checkoutTextSnapshots = pgTable("checkout_text_snapshots", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  checkoutRef: varchar("checkout_ref", { length: 160 }).notNull(), documentKey: varchar("document_key", { length: 160 }).notNull(),
  revisionId: uuid("revision_id").notNull(), title: varchar("title", { length: 200 }).notNull(),
  renderedText: text("rendered_text").notNull(), sha256: varchar("sha256", { length: 64 }).notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("checkout_text_snapshot_ref_unique").on(t.storeId, t.checkoutRef, t.documentKey), foreignKey({ columns: [t.storeId, t.revisionId], foreignColumns: [contentRevisions.storeId, contentRevisions.id] })]);
export const consentDecisions = pgTable("consent_decisions", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  subjectRef: varchar("subject_ref", { length: 160 }).notNull(), checkoutRef: varchar("checkout_ref", { length: 160 }),
  purpose: varchar("purpose", { length: 32 }).notNull(), channel: varchar("channel", { length: 16 }).notNull(),
  decision: varchar("decision", { length: 16 }).notNull(), documentRevisionId: uuid("document_revision_id"),
  evidenceRef: varchar("evidence_ref", { length: 160 }).notNull(), occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("consent_subject_time_idx").on(t.storeId, t.subjectRef, t.occurredAt), index("consent_checkout_idx").on(t.storeId, t.checkoutRef), foreignKey({ columns: [t.storeId, t.documentRevisionId], foreignColumns: [contentRevisions.storeId, contentRevisions.id] }), check("consent_purpose_valid", sql`${t.purpose} IN ('disclosure','contract','marketing','analytics','cookies')`), check("consent_channel_valid", sql`${t.channel} IN ('web','email','sms')`), check("consent_decision_valid", sql`${t.decision} IN ('accepted','rejected','withdrawn','seen')`)]);
export const privacyRequests = pgTable("privacy_requests", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  subjectRef: varchar("subject_ref", { length: 160 }).notNull(), requestRef: varchar("request_ref", { length: 160 }).notNull(),
  status: varchar("status", { length: 16 }).default("received").notNull(), receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
}, (t) => [uniqueIndex("privacy_request_ref_unique").on(t.storeId, t.requestRef), index("privacy_subject_idx").on(t.storeId, t.subjectRef), check("privacy_request_status_valid", sql`${t.status} IN ('received','reviewing','resolved')`)]);

export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  profileId: uuid("profile_id"), orderId: uuid("order_id"), subject: varchar("subject", { length: 160 }).notNull(),
  status: varchar("status", { length: 20 }).default("open").notNull(), createdBy: varchar("created_by", { length: 128 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("support_tickets_store_id_unique").on(t.storeId, t.id), index("support_tickets_store_status_idx").on(t.storeId, t.status, t.updatedAt), foreignKey({ columns: [t.storeId, t.profileId], foreignColumns: [customerProfiles.storeId, customerProfiles.id] }), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), check("support_ticket_status_valid", sql`${t.status} IN ('open','waiting','answered','resolved')`)]);
export const supportMessages = pgTable("support_messages", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), ticketId: uuid("ticket_id").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(), body: text("body").notNull(), authorRef: varchar("author_ref", { length: 128 }).notNull(),
  mailEventId: uuid("mail_event_id"), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("support_messages_ticket_idx").on(t.storeId, t.ticketId, t.createdAt), foreignKey({ columns: [t.storeId, t.ticketId], foreignColumns: [supportTickets.storeId, supportTickets.id] }), check("support_message_kind_valid", sql`${t.kind} IN ('customer','reply','note')`), check("support_message_body_valid", sql`length(${t.body}) BETWEEN 1 AND 5000`)]);
export const adminNotificationReads = pgTable("admin_notification_reads", {
  storeId: uuid("store_id").notNull().references(() => stores.id), staffEmail: varchar("staff_email", { length: 254 }).notNull(),
  sourceKind: varchar("source_kind", { length: 32 }).notNull(), sourceId: uuid("source_id").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.staffEmail, t.sourceKind, t.sourceId] })]);

export const adminNotifications = pgTable("admin_notifications", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  eventKey: varchar("event_key", { length: 180 }).notNull(), kind: varchar("kind", { length: 32 }).notNull(), sourceId: uuid("source_id").notNull(),
  requiredPermission: varchar("required_permission", { length: 64 }).notNull(), priority: varchar("priority", { length: 16 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(), message: varchar("message", { length: 500 }).notNull(), href: varchar("href", { length: 300 }).notNull(),
  revision: integer("revision").default(1).notNull(), occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(), resolvedAt: timestamp("resolved_at", { withTimezone: true }),
}, (t) => [uniqueIndex("admin_notification_event_unique").on(t.storeId, t.eventKey), index("admin_notification_feed_idx").on(t.storeId, t.occurredAt, t.id), check("admin_notification_valid", sql`${t.priority} IN ('info','attention','critical') AND ${t.revision}>0 AND ${t.href} LIKE '/yonetim/%'`)]);
export const adminNotificationSettings = pgTable("admin_notification_settings", {
  storeId: uuid("store_id").primaryKey().references(() => stores.id, { onDelete: "cascade" }), lowStockThreshold: integer("low_stock_threshold").default(5).notNull(),
}, (t) => [check("admin_notification_threshold_valid", sql`${t.lowStockThreshold} BETWEEN 0 AND 1000000000`)]);

export const customerProfiles = pgTable("customer_profiles", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  userId: text("user_id").references(() => user.id), kind: varchar("kind", { length: 16 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(), email: varchar("email", { length: 254 }).notNull(),
  membershipActivatedAt: timestamp("membership_activated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("customer_profiles_store_id_unique").on(t.storeId, t.id), uniqueIndex("customer_profiles_store_user_unique").on(t.storeId, t.userId), index("customer_profiles_store_created_idx").on(t.storeId, t.createdAt, t.id), index("customer_profiles_store_email_idx").on(t.storeId, t.email), check("customer_profile_kind_valid", sql`${t.kind} IN ('guest','member')`), check("customer_profile_identity_valid", sql`(${t.kind} = 'guest' AND ${t.userId} IS NULL AND ${t.membershipActivatedAt} IS NULL) OR (${t.kind} = 'member' AND ${t.userId} IS NOT NULL)`)]);
export const customerAddresses = pgTable("customer_addresses", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), profileId: uuid("profile_id").notNull(),
  label: varchar("label", { length: 80 }).notNull(), recipient: varchar("recipient", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 32 }).default("").notNull(), country: varchar("country", { length: 2 }).default("TR").notNull(),
  province: varchar("province", { length: 100 }).notNull(), district: varchar("district", { length: 100 }).notNull(),
  line1: varchar("line1", { length: 300 }).notNull(), line2: varchar("line2", { length: 300 }).default("").notNull(),
  postalCode: varchar("postal_code", { length: 20 }).default("").notNull(), isDefault: boolean("is_default").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("customer_addresses_store_id_unique").on(t.storeId, t.id), index("customer_addresses_profile_idx").on(t.storeId, t.profileId), foreignKey({ columns: [t.storeId, t.profileId], foreignColumns: [customerProfiles.storeId, customerProfiles.id] }), check("customer_address_country_valid", sql`${t.country} = 'TR'`)]);
export const guestOwnershipClaims = pgTable("guest_ownership_claims", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), profileId: uuid("profile_id").notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }), claimedByUserId: text("claimed_by_user_id").references(() => user.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("guest_claim_token_unique").on(t.tokenHash), index("guest_claim_profile_idx").on(t.storeId, t.profileId), foreignKey({ columns: [t.storeId, t.profileId], foreignColumns: [customerProfiles.storeId, customerProfiles.id] })]);
export const customerEmailTokens = pgTable("customer_email_tokens", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("customer_email_tokens_expiry_idx").on(t.expiresAt)]);

export const taxClasses = pgTable("tax_classes", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  name: varchar("name", { length: 100 }).notNull(), basisPoints: integer("basis_points").notNull(),
}, (t) => [uniqueIndex("tax_store_id_unique").on(t.storeId, t.id), uniqueIndex("tax_store_rate_unique").on(t.storeId, t.basisPoints), check("tax_rate_valid", sql`${t.basisPoints} BETWEEN 0 AND 10000`)]);
export const products = pgTable("products", {
  id: uuid("id").primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  title: varchar("title", { length: 200 }).notNull(), slug: varchar("slug", { length: 160 }).notNull(), description: text("description").default("").notNull(),
  brand: varchar("brand", { length: 100 }).default("").notNull(), tags: jsonb("tags").$type<string[]>().default([]).notNull(),
  seoTitle: varchar("seo_title", { length: 70 }).default("").notNull(), seoDescription: varchar("seo_description", { length: 160 }).default("").notNull(),
  options: jsonb("options").$type<{ name: string; values: string[] }[]>().default([]).notNull(), taxClassId: uuid("tax_class_id").notNull(),
  status: varchar("status", { length: 16 }).default("draft").notNull(), version: integer("version").default(1).notNull(),
  creationHash: varchar("creation_hash", { length: 64 }),
  firstPublishedAt: timestamp("first_published_at", { withTimezone: true }),
  storefront: jsonb("storefront").$type<{ departments: string[]; fabric: string; fit: string; care: string; sizeGuide: string }>().default({ departments: ["kadin"], fabric: "", fit: "", care: "", sizeGuide: "" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("products_store_id_unique").on(t.storeId, t.id), uniqueIndex("products_store_slug_unique").on(t.storeId, t.slug), index("products_store_updated_idx").on(t.storeId, t.updatedAt, t.id), index("products_store_status_idx").on(t.storeId, t.status), foreignKey({ columns: [t.storeId, t.taxClassId], foreignColumns: [taxClasses.storeId, taxClasses.id] }), check("product_status_valid", sql`${t.status} IN ('draft','published','archived')`), check("product_version_positive", sql`${t.version} > 0`)]);
export const productPaths = pgTable("product_paths", {
  storeId: uuid("store_id").notNull(), slug: varchar("slug", { length: 160 }).notNull(), productId: uuid("product_id").notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.slug] }), foreignKey({ columns: [t.storeId, t.productId], foreignColumns: [products.storeId, products.id] })]);
export const productVariants = pgTable("product_variants", {
  id: uuid("id").primaryKey(), storeId: uuid("store_id").notNull(), productId: uuid("product_id").notNull(),
  sku: varchar("sku", { length: 64 }).notNull(), barcode: varchar("barcode", { length: 64 }).default("").notNull(),
  values: jsonb("option_values").$type<string[]>().notNull(), combinationKey: text("combination_key").notNull(),
  active: boolean("active").default(true).notNull(), retired: boolean("retired").default(false).notNull(),
  weightGrams: integer("weight_grams"), lengthMm: integer("length_mm"), widthMm: integer("width_mm"), heightMm: integer("height_mm"),
}, (t) => [uniqueIndex("variant_store_id_unique").on(t.storeId, t.id), uniqueIndex("variant_store_sku_unique").on(t.storeId, t.sku), uniqueIndex("variant_product_combination_unique").on(t.productId, t.combinationKey).where(sql`${t.retired} = false`), index("variant_store_product_idx").on(t.storeId, t.productId), foreignKey({ columns: [t.storeId, t.productId], foreignColumns: [products.storeId, products.id] }), check("variant_sku_canonical", sql`${t.sku} = upper(${t.sku}) AND length(${t.sku}) > 0`), check("variant_dimensions_valid", sql`(${t.weightGrams} IS NULL OR ${t.weightGrams} BETWEEN 0 AND 1000000) AND (${t.lengthMm} IS NULL OR ${t.lengthMm} BETWEEN 0 AND 100000) AND (${t.widthMm} IS NULL OR ${t.widthMm} BETWEEN 0 AND 100000) AND (${t.heightMm} IS NULL OR ${t.heightMm} BETWEEN 0 AND 100000)`)]);
export const variantPrices = pgTable("variant_prices", {
  variantId: uuid("variant_id").primaryKey(), storeId: uuid("store_id").notNull(), currency: varchar("currency", { length: 3 }).default("TRY").notNull(),
  amountMinor: bigint("amount_minor", { mode: "bigint" }).notNull(), compareAtMinor: bigint("compare_at_minor", { mode: "bigint" }), costMinor: bigint("cost_minor", { mode: "bigint" }),
}, (t) => [foreignKey({ columns: [t.storeId, t.variantId], foreignColumns: [productVariants.storeId, productVariants.id] }), check("price_currency_valid", sql`${t.currency} = 'TRY'`), check("price_amount_valid", sql`${t.amountMinor} BETWEEN 0 AND 999999999999 AND (${t.compareAtMinor} IS NULL OR (${t.compareAtMinor} > ${t.amountMinor} AND ${t.compareAtMinor} <= 999999999999)) AND (${t.costMinor} IS NULL OR ${t.costMinor} BETWEEN 0 AND 999999999999)`)]);
export const inventoryBalances = pgTable("inventory_balances", {
  storeId: uuid("store_id").notNull(), variantId: uuid("variant_id").notNull(),
  physical: integer("physical").default(0).notNull(), unsellable: integer("unsellable").default(0).notNull(), reserved: integer("reserved").default(0).notNull(),
  lowThreshold: integer("low_threshold").default(0).notNull(), version: integer("version").default(1).notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.variantId] }), foreignKey({ columns: [t.storeId, t.variantId], foreignColumns: [productVariants.storeId, productVariants.id] }), index("inventory_low_idx").on(t.storeId, t.physical), check("inventory_nonnegative", sql`${t.physical} >= 0 AND ${t.unsellable} >= 0 AND ${t.reserved} >= 0 AND ${t.lowThreshold} >= 0 AND ${t.version} > 0 AND ${t.physical} >= ${t.unsellable} + ${t.reserved}`)]);
export const inventoryReservations = pgTable("inventory_reservations", {
  id: uuid("id").primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id), sourceRef: varchar("source_ref", { length: 160 }).notNull(),
  status: varchar("status", { length: 16 }).default("active").notNull(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), closedAt: timestamp("closed_at", { withTimezone: true }),
}, (t) => [uniqueIndex("inventory_reservation_store_id_unique").on(t.storeId, t.id), uniqueIndex("inventory_reservation_source_unique").on(t.storeId, t.sourceRef), index("inventory_reservation_expiry_idx").on(t.status, t.expiresAt), check("inventory_reservation_status_valid", sql`${t.status} IN ('active','released','expired','committed','review')`) ]);
export const inventoryReservationItems = pgTable("inventory_reservation_items", {
  storeId: uuid("store_id").notNull(), reservationId: uuid("reservation_id").notNull(), variantId: uuid("variant_id").notNull(), quantity: integer("quantity").notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.reservationId, t.variantId] }), foreignKey({ columns: [t.storeId, t.reservationId], foreignColumns: [inventoryReservations.storeId, inventoryReservations.id] }), foreignKey({ columns: [t.storeId, t.variantId], foreignColumns: [productVariants.storeId, productVariants.id] }), check("inventory_reservation_quantity_positive", sql`${t.quantity} > 0`)]);
export const inventoryMovements = pgTable("inventory_movements", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), variantId: uuid("variant_id").notNull(), reservationId: uuid("reservation_id"),
  kind: varchar("kind", { length: 32 }).notNull(), quantity: integer("quantity").notNull(), reason: varchar("reason", { length: 500 }).notNull(),
  actorKind: varchar("actor_kind", { length: 16 }).notNull(), actorRef: varchar("actor_ref", { length: 160 }).notNull(), sourceRef: varchar("source_ref", { length: 160 }),
  physicalBefore: integer("physical_before").notNull(), physicalAfter: integer("physical_after").notNull(), unsellableBefore: integer("unsellable_before").notNull(), unsellableAfter: integer("unsellable_after").notNull(), reservedBefore: integer("reserved_before").notNull(), reservedAfter: integer("reserved_after").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("inventory_movement_variant_time_idx").on(t.storeId, t.variantId, t.occurredAt, t.id), foreignKey({ columns: [t.storeId, t.variantId], foreignColumns: [productVariants.storeId, productVariants.id] }), foreignKey({ columns: [t.storeId, t.reservationId], foreignColumns: [inventoryReservations.storeId, inventoryReservations.id] }), check("inventory_movement_quantity_valid", sql`${t.quantity} >= 0`), check("inventory_movement_kind_valid", sql`${t.kind} IN ('add','remove','count','quarantine','release_quarantine','reserve','release_reservation','expire','sale','late_sale','return_accept','review')`) ]);
export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id),
  source: jsonb("source").$type<Record<string, unknown>>().notNull(),
  fileName: varchar("file_name", {length: 250}).default("").notNull(), altText: varchar("alt_text", {length: 250}).default("").notNull(), focalX: integer("focal_x").default(50).notNull(), focalY: integer("focal_y").default(50).notNull(), deletedAt: timestamp("deleted_at", {withTimezone: true}),
  contentType: varchar("content_type", { length: 32 }).notNull(),
  bytes: integer("bytes").notNull(),
  width: integer("width"),
  height: integer("height"),
  status: varchar("status", { length: 16 }).default("processing").notNull(),
  errorCode: varchar("error_code", { length: 64 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("media_assets_store_id_unique").on(t.storeId, t.id),
  index("media_assets_store_status_idx").on(t.storeId, t.status, t.createdAt),
  check("media_asset_status_valid", sql`${t.status} IN ('processing', 'ready', 'error', 'detached')`),
  check("media_asset_bytes_valid", sql`${t.bytes} > 0 AND ${t.bytes} <= 10000000`),
  check("media_asset_dimensions_valid", sql`(${t.width} IS NULL OR ${t.width} BETWEEN 1 AND 10000) AND (${t.height} IS NULL OR ${t.height} BETWEEN 1 AND 10000)`),
]);
export const mediaDerivatives = pgTable("media_derivatives", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull(),
  assetId: uuid("asset_id").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  reference: jsonb("reference").$type<Record<string, unknown>>().notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("media_derivative_kind_unique").on(t.assetId, t.kind),
  index("media_derivatives_store_asset_idx").on(t.storeId, t.assetId),
  foreignKey({ columns: [t.storeId, t.assetId], foreignColumns: [mediaAssets.storeId, mediaAssets.id] }),
  check("media_derivative_kind_valid", sql`${t.kind} IN ('small', 'medium', 'large')`),
]);
export const productMedia = pgTable("product_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull(),
  productId: uuid("product_id").notNull(),
  assetId: uuid("asset_id").notNull(),
  variantId: uuid("variant_id"),
  role: varchar("role", { length: 16 }).default("gallery").notNull(),
  position: integer("position").default(0).notNull(),
  altText: varchar("alt_text", { length: 250 }).default("").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("product_media_asset_unique").on(t.productId, t.assetId),
  index("product_media_product_order_idx").on(t.storeId, t.productId, t.position, t.id),
  foreignKey({ columns: [t.storeId, t.productId], foreignColumns: [products.storeId, products.id] }),
  foreignKey({ columns: [t.storeId, t.assetId], foreignColumns: [mediaAssets.storeId, mediaAssets.id] }),
  foreignKey({ columns: [t.storeId, t.variantId], foreignColumns: [productVariants.storeId, productVariants.id] }),
  check("product_media_role_valid", sql`${t.role} IN ('cover', 'gallery')`),
  check("product_media_position_valid", sql`${t.position} >= 0`),
]);

export const staffMembers = pgTable("staff_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id),
  userId: text("user_id").notNull().references(() => user.id),
  role: varchar("role", { length: 16 }).notNull(),
  status: varchar("status", { length: 16 }).default("active").notNull(),
  permissions: jsonb("permissions").$type<string[]>().default([]).notNull(),
  version: integer("version").default(1).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("staff_store_user_unique").on(table.storeId, table.userId),
  check("staff_role_valid", sql`${table.role} IN ('owner', 'admin', 'manager', 'employee')`),
  check("staff_status_valid", sql`${table.status} IN ('active', 'disabled')`),
]);

export const staffInvitations = pgTable("staff_invitations", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: varchar("role", { length: 16 }).notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
export const carts = pgTable("carts", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  customerId: uuid("customer_id"), guestTokenHash: varchar("guest_token_hash", { length: 64 }),
  status: varchar("status", { length: 16 }).default("active").notNull(), version: integer("version").default(1).notNull(),
  currency: varchar("currency", { length: 3 }).default("TRY").notNull(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  couponCode: varchar("coupon_code", { length: 64 }).default("").notNull(),
  notice: text("notice").default("").notNull(),
  recoveryOrderId: uuid("recovery_order_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("carts_store_id_unique").on(t.storeId, t.id),
  uniqueIndex("carts_guest_token_unique").on(t.storeId, t.guestTokenHash).where(sql`${t.guestTokenHash} IS NOT NULL AND ${t.status} = 'active'`),
  uniqueIndex("carts_customer_active_unique").on(t.storeId, t.customerId).where(sql`${t.customerId} IS NOT NULL AND ${t.status} = 'active'`),
  foreignKey({ columns: [t.storeId, t.customerId], foreignColumns: [customerProfiles.storeId, customerProfiles.id] }),
  check("cart_status_valid", sql`${t.status} IN ('active','converted','expired')`),
  check("cart_version_valid", sql`${t.version} > 0`),
  check("cart_currency_valid", sql`${t.currency} = 'TRY'`),
]);
export const cartItems = pgTable("cart_items", {
  storeId: uuid("store_id").notNull(), cartId: uuid("cart_id").notNull(), variantId: uuid("variant_id").notNull(),
  quantity: integer("quantity").notNull(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  seenPriceMinor: bigint("seen_price_minor", { mode: "bigint" }),
}, (t) => [
  primaryKey({ columns: [t.storeId, t.cartId, t.variantId] }),
  foreignKey({ columns: [t.cartId], foreignColumns: [carts.id] }),
  foreignKey({ columns: [t.storeId, t.variantId], foreignColumns: [productVariants.storeId, productVariants.id] }),
  check("cart_item_quantity_valid", sql`${t.quantity} BETWEEN 1 AND 1000`),
]);
export const checkoutQuotes = pgTable("checkout_quotes", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), cartId: uuid("cart_id").notNull(),
  cartVersion: integer("cart_version").notNull(), status: varchar("status", { length: 16 }).default("active").notNull(),
  snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(), payableMinor: bigint("payable_minor", { mode: "bigint" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("checkout_quote_store_id_unique").on(t.storeId, t.id),
  index("checkout_quote_cart_idx").on(t.storeId, t.cartId, t.createdAt),
  foreignKey({ columns: [t.cartId], foreignColumns: [carts.id] }),
  check("checkout_quote_status_valid", sql`${t.status} IN ('active','expired','accepted')`),
  check("checkout_quote_amount_valid", sql`${t.payableMinor} >= 0`),
]);
export const checkoutIntents = pgTable("checkout_intents", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), cartId: uuid("cart_id").notNull(), quoteId: uuid("quote_id").notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 160 }).notNull(), status: varchar("status", { length: 16 }).default("started").notNull(),
  snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(), stockReservationId: uuid("stock_reservation_id"), promotionSourceRef: varchar("promotion_source_ref", { length: 160 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("checkout_intent_store_id_unique").on(t.storeId, t.id),
  uniqueIndex("checkout_intent_idempotency_unique").on(t.storeId, t.idempotencyKey),
  index("checkout_intent_quote_idx").on(t.storeId, t.quoteId),
  index("checkout_intent_cart_status_idx").on(t.storeId, t.cartId, t.status),
  foreignKey({ columns: [t.cartId], foreignColumns: [carts.id] }),
  foreignKey({ columns: [t.quoteId], foreignColumns: [checkoutQuotes.id] }),
  check("checkout_intent_status_valid", sql`${t.status} IN ('started','reserved','failed','converted')`),
]);

export const orders = pgTable('orders', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull().references(() => stores.id),
  checkoutIntentId: uuid('checkout_intent_id').notNull(), cartId: uuid('cart_id').notNull(), customerId: uuid('customer_id'),
  status: varchar('status', { length: 16 }).default('pending').notNull(), paymentStatus: varchar('payment_status', { length: 16 }).default('pending').notNull(),
  fulfillmentStatus: varchar('fulfillment_status', { length: 16 }).default('unfulfilled').notNull(), shippingStatus: varchar('shipping_status', { length: 24 }).default('pending').notNull(), refundStatus: varchar('refund_status', { length: 16 }).default('none').notNull(),
  currency: varchar('currency', { length: 3 }).default('TRY').notNull(), payableMinor: bigint('payable_minor', { mode: 'bigint' }).notNull(),
  addressSnapshot: jsonb('address_snapshot').$type<Record<string, unknown>>().notNull(), quoteSnapshot: jsonb('quote_snapshot').$type<Record<string, unknown>>().notNull(), consentSnapshot: jsonb('consent_snapshot').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex('orders_store_id_unique').on(t.storeId, t.id), uniqueIndex('orders_checkout_intent_unique').on(t.storeId, t.checkoutIntentId), index('orders_store_created_idx').on(t.storeId, t.createdAt, t.id), index('orders_store_customer_created_idx').on(t.storeId, t.customerId, t.createdAt, t.id), foreignKey({ columns: [t.storeId, t.checkoutIntentId], foreignColumns: [checkoutIntents.storeId, checkoutIntents.id] }), foreignKey({ columns: [t.storeId, t.cartId], foreignColumns: [carts.storeId, carts.id] }), foreignKey({ columns: [t.storeId, t.customerId], foreignColumns: [customerProfiles.storeId, customerProfiles.id] }), check('orders_states_valid', sql`${t.status} IN ('pending','confirmed','cancelled') AND ${t.paymentStatus} IN ('pending','paid','failed','review','refunded') AND ${t.fulfillmentStatus} IN ('unfulfilled','preparing','fulfilled','cancelled') AND ${t.shippingStatus} IN ('pending','partially_shipped','shipped','delivered','issue','returned') AND ${t.refundStatus} IN ('none','partial','full')`), check('orders_amount_valid', sql`${t.currency} = 'TRY' AND ${t.payableMinor} >= 0`)]);
export const orderItems = pgTable('order_items', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id').notNull(), variantId: uuid('variant_id').notNull(),
  quantity: integer('quantity').notNull(), titleSnapshot: varchar('title_snapshot', { length: 200 }).notNull(), skuSnapshot: varchar('sku_snapshot', { length: 64 }).notNull(),
  lineSnapshot: jsonb('line_snapshot').$type<Record<string, unknown>>().notNull(), createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex('order_items_store_id_unique').on(t.storeId, t.id), uniqueIndex('order_items_variant_unique').on(t.storeId, t.orderId, t.variantId), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), check('order_items_quantity_valid', sql`${t.quantity} BETWEEN 1 AND 1000`)]);
export const orderEvents = pgTable('order_events', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id').notNull(), kind: varchar('kind', { length: 64 }).notNull(),
  actorKind: varchar('actor_kind', { length: 16 }).notNull(), actorRef: varchar('actor_ref', { length: 128 }), detail: jsonb('detail').$type<Record<string, unknown>>().default({}).notNull(), occurredAt: timestamp('occurred_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index('order_events_order_time_idx').on(t.storeId, t.orderId, t.occurredAt, t.id), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] })]);
export const transactionMailEvents = pgTable('transaction_mail_events', {
  orderEventId: uuid('order_event_id').primaryKey().references(() => orderEvents.id), storeId: uuid('store_id').notNull().references(() => stores.id),
  mailEventId: uuid('mail_event_id'), status: varchar('status', { length: 16 }).notNull(), createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index('transaction_mail_events_store_idx').on(t.storeId, t.createdAt), check('transaction_mail_status_valid', sql`${t.status} IN ('queued','skipped')`)]);

export const paymentAttempts = pgTable('payment_attempts', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id').notNull(),
  provider: varchar('provider', { length: 32 }).notNull(), merchantOrderId: varchar('merchant_order_id', { length: 64 }).notNull(), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
  status: varchar('status', { length: 24 }).default('created').notNull(), currency: varchar('currency', { length: 3 }).default('TRY').notNull(), requestedAmountMinor: bigint('requested_amount_minor', { mode: 'bigint' }).notNull(), capturedAmountMinor: bigint('captured_amount_minor', { mode: 'bigint' }),
  sessionToken: varchar('session_token', { length: 1024 }), sessionTokenHash: varchar('session_token_hash', { length: 64 }), failureCode: varchar('failure_code', { length: 64 }), failureMessage: varchar('failure_message', { length: 500 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(), paidAt: timestamp('paid_at', { withTimezone: true }),
}, (t) => [uniqueIndex('payment_attempts_store_id_unique').on(t.storeId, t.id), uniqueIndex('payment_attempts_merchant_order_unique').on(t.merchantOrderId), uniqueIndex('payment_attempts_idempotency_unique').on(t.storeId, t.idempotencyKey), index('payment_attempts_order_idx').on(t.storeId, t.orderId, t.createdAt), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), check('payment_attempt_status_valid', sql`${t.status} IN ('created','session_ready','pending','paid','failed','review')`), check('payment_attempt_amount_valid', sql`${t.currency} = 'TRY' AND ${t.requestedAmountMinor} >= 0 AND (${t.capturedAmountMinor} IS NULL OR ${t.capturedAmountMinor} >= 0)`)]);

export const paymentNotifications = pgTable('payment_notifications', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), attemptId: uuid('attempt_id').notNull(), dedupeHash: varchar('dedupe_hash', { length: 64 }).notNull(),
  providerStatus: varchar('provider_status', { length: 16 }).notNull(), totalAmountMinor: bigint('total_amount_minor', { mode: 'bigint' }).notNull(), paymentAmountMinor: bigint('payment_amount_minor', { mode: 'bigint' }), currency: varchar('currency', { length: 8 }), paymentType: varchar('payment_type', { length: 16 }), testMode: boolean('test_mode'),
  failedReasonCode: varchar('failed_reason_code', { length: 64 }), failedReasonMessage: varchar('failed_reason_message', { length: 500 }), processingStatus: varchar('processing_status', { length: 16 }).default('received').notNull(),
  receivedAt: timestamp('received_at', { withTimezone: true }).defaultNow().notNull(), processedAt: timestamp('processed_at', { withTimezone: true }),
}, (t) => [uniqueIndex('payment_notifications_dedupe_unique').on(t.storeId, t.dedupeHash), index('payment_notifications_attempt_idx').on(t.storeId, t.attemptId, t.receivedAt), foreignKey({ columns: [t.storeId, t.attemptId], foreignColumns: [paymentAttempts.storeId, paymentAttempts.id] }), check('payment_notification_status_valid', sql`${t.providerStatus} IN ('success','failed') AND ${t.processingStatus} IN ('received','applied','duplicate','rejected','review') AND ${t.totalAmountMinor} >= 0 AND (${t.paymentAmountMinor} IS NULL OR ${t.paymentAmountMinor} >= 0)`)]);

export const commerceOutbox = pgTable('commerce_outbox', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull().references(() => stores.id), aggregateKind: varchar('aggregate_kind', { length: 32 }).notNull(), aggregateRef: uuid('aggregate_ref').notNull(), kind: varchar('kind', { length: 64 }).notNull(), dedupeKey: varchar('dedupe_key', { length: 160 }).notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().default({}).notNull(), status: varchar('status', { length: 16 }).default('pending').notNull(), attempts: integer('attempts').default(0).notNull(), createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), publishedAt: timestamp('published_at', { withTimezone: true }),
}, (t) => [uniqueIndex('commerce_outbox_dedupe_unique').on(t.storeId, t.dedupeKey), index('commerce_outbox_status_idx').on(t.storeId, t.status, t.createdAt), check('commerce_outbox_status_valid', sql`${t.status} IN ('pending','published','failed','review') AND ${t.attempts} >= 0`)]);

export const fulfillmentPackages = pgTable('fulfillment_packages', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id').notNull(), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
  status: varchar('status', { length: 24 }).default('draft').notNull(), createdBy: varchar('created_by', { length: 128 }).notNull(), createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex('fulfillment_packages_store_id_unique').on(t.storeId, t.id), uniqueIndex('fulfillment_packages_idempotency_unique').on(t.storeId, t.idempotencyKey), index('fulfillment_packages_order_idx').on(t.storeId, t.orderId, t.createdAt), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), check('fulfillment_package_status_valid', sql`${t.status} IN ('draft','ready','shipped','delivered','issue','cancelled')`)]);

export const fulfillmentPackageItems = pgTable('fulfillment_package_items', {
  storeId: uuid('store_id').notNull(), packageId: uuid('package_id').notNull(), orderItemId: uuid('order_item_id').notNull(), quantity: integer('quantity').notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.packageId, t.orderItemId] }), foreignKey({ columns: [t.storeId, t.packageId], foreignColumns: [fulfillmentPackages.storeId, fulfillmentPackages.id] }), foreignKey({ columns: [t.storeId, t.orderItemId], foreignColumns: [orderItems.storeId, orderItems.id] }), check('fulfillment_package_item_quantity_valid', sql`${t.quantity} > 0`)]);

export const shipments = pgTable('shipments', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), packageId: uuid('package_id').notNull(), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
  method: varchar('method', { length: 16 }).notNull(), provider: varchar('provider', { length: 32 }).notNull(), carrier: varchar('carrier', { length: 100 }).notNull(), status: varchar('status', { length: 24 }).default('shipped').notNull(),
  trackingCode: varchar('tracking_code', { length: 160 }), trackingUrl: varchar('tracking_url', { length: 2048 }), trackingVerification: varchar('tracking_verification', { length: 24 }).default('none').notNull(), labelReference: jsonb('label_reference').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex('shipments_store_id_unique').on(t.storeId, t.id), uniqueIndex('shipments_package_unique').on(t.storeId, t.packageId), uniqueIndex('shipments_idempotency_unique').on(t.storeId, t.idempotencyKey), index('shipments_status_idx').on(t.storeId, t.status, t.createdAt), foreignKey({ columns: [t.storeId, t.packageId], foreignColumns: [fulfillmentPackages.storeId, fulfillmentPackages.id] }), check('shipment_state_valid', sql`${t.method} IN ('manual','provider') AND ${t.status} IN ('shipped','delivered','issue','cancelled','review') AND ${t.trackingVerification} IN ('none','operator','provider')`)]);

export const returnRequests = pgTable('return_requests', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id').notNull(), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
  status: varchar('status', { length: 24 }).default('requested').notNull(), reason: varchar('reason', { length: 500 }).notNull(), resolution: varchar('resolution', { length: 500 }), createdBy: varchar('created_by', { length: 128 }).notNull(), reviewedBy: varchar('reviewed_by', { length: 128 }), receivedBy: varchar('received_by', { length: 128 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(), receivedAt: timestamp('received_at', { withTimezone: true }), resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (t) => [uniqueIndex('return_requests_store_id_unique').on(t.storeId, t.id), uniqueIndex('return_requests_idempotency_unique').on(t.storeId, t.idempotencyKey), index('return_requests_order_idx').on(t.storeId, t.orderId, t.createdAt), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), check('return_request_status_valid', sql`${t.status} IN ('requested','reviewing','waiting_item','received','accepted','rejected','cancelled')`)]);

export const returnRequestItems = pgTable('return_request_items', {
  storeId: uuid('store_id').notNull(), returnId: uuid('return_id').notNull(), orderItemId: uuid('order_item_id').notNull(), quantity: integer('quantity').notNull(),
  status: varchar('status', { length: 16 }).default('pending').notNull(), stockDecision: varchar('stock_decision', { length: 16 }).default('pending').notNull(), stockAppliedAt: timestamp('stock_applied_at', { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.storeId, t.returnId, t.orderItemId] }), foreignKey({ columns: [t.storeId, t.returnId], foreignColumns: [returnRequests.storeId, returnRequests.id] }), foreignKey({ columns: [t.storeId, t.orderItemId], foreignColumns: [orderItems.storeId, orderItems.id] }), check('return_request_item_valid', sql`${t.quantity} > 0 AND ${t.status} IN ('pending','accepted','rejected') AND ${t.stockDecision} IN ('pending','restock','quarantine','no_stock')`)]);

export const refundRequests = pgTable('refund_requests', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id').notNull(), returnId: uuid('return_id'), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
  status: varchar('status', { length: 24 }).default('pending_external').notNull(), process: varchar('process', { length: 24 }).default('manual_external').notNull(), providerReference: varchar('provider_reference', { length: 200 }), reason: varchar('reason', { length: 500 }).notNull(), currency: varchar('currency', { length: 3 }).default('TRY').notNull(), requestedAmountMinor: bigint('requested_amount_minor', { mode: 'bigint' }).notNull(), refundedAmountMinor: bigint('refunded_amount_minor', { mode: 'bigint' }), requestedBy: varchar('requested_by', { length: 128 }).notNull(), resolvedBy: varchar('resolved_by', { length: 128 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(), resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (t) => [uniqueIndex('refund_requests_store_id_unique').on(t.storeId, t.id), uniqueIndex('refund_requests_idempotency_unique').on(t.storeId, t.idempotencyKey), index('refund_requests_order_idx').on(t.storeId, t.orderId, t.createdAt), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), foreignKey({ columns: [t.storeId, t.returnId], foreignColumns: [returnRequests.storeId, returnRequests.id] }), check('refund_request_valid', sql`${t.status} IN ('pending_external','processing','review','succeeded','failed','cancelled') AND ${t.process} IN ('manual_external','provider') AND ${t.currency} = 'TRY' AND ${t.requestedAmountMinor} > 0 AND (${t.refundedAmountMinor} IS NULL OR ${t.refundedAmountMinor} >= 0)`)]);

export const refundRequestItems = pgTable('refund_request_items', {
  storeId: uuid('store_id').notNull(), refundId: uuid('refund_id').notNull(), orderItemId: uuid('order_item_id').notNull(), quantity: integer('quantity').notNull(), unitIndexes: jsonb('unit_indexes').$type<number[]>().notNull(), amountMinor: bigint('amount_minor', { mode: 'bigint' }).notNull(), taxMinor: bigint('tax_minor', { mode: 'bigint' }).notNull(), allocationSnapshot: jsonb('allocation_snapshot').$type<Record<string, unknown>>().notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.refundId, t.orderItemId] }), foreignKey({ columns: [t.storeId, t.refundId], foreignColumns: [refundRequests.storeId, refundRequests.id] }), foreignKey({ columns: [t.storeId, t.orderItemId], foreignColumns: [orderItems.storeId, orderItems.id] }), check('refund_request_item_valid', sql`${t.quantity} > 0 AND ${t.amountMinor} > 0 AND ${t.taxMinor} >= 0`)]);

export const financialEntries = pgTable('financial_entries', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id'), refundId: uuid('refund_id'), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(), kind: varchar('kind', { length: 24 }).notNull(), status: varchar('status', { length: 16 }).default('confirmed').notNull(), source: varchar('source', { length: 32 }).notNull(), sourceReference: varchar('source_reference', { length: 200 }), currency: varchar('currency', { length: 3 }).default('TRY').notNull(), amountMinor: bigint('amount_minor', { mode: 'bigint' }).notNull(), occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(), createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex('financial_entries_store_id_unique').on(t.storeId, t.id), uniqueIndex('financial_entries_idempotency_unique').on(t.storeId, t.idempotencyKey), index('financial_entries_order_idx').on(t.storeId, t.orderId, t.occurredAt), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), foreignKey({ columns: [t.storeId, t.refundId], foreignColumns: [refundRequests.storeId, refundRequests.id] }), check('financial_entry_valid', sql`${t.kind} IN ('capture','refund','commission','payout','bank_transfer') AND ${t.status} IN ('pending','confirmed','unknown','failed') AND ${t.currency} = 'TRY' AND ${t.amountMinor} >= 0`)]);

export const reconciliationCases = pgTable('reconciliation_cases', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id'), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(), status: varchar('status', { length: 16 }).default('open').notNull(), expectedAmountMinor: bigint('expected_amount_minor', { mode: 'bigint' }), observedAmountMinor: bigint('observed_amount_minor', { mode: 'bigint' }), reason: varchar('reason', { length: 500 }), resolution: varchar('resolution', { length: 1000 }), openedBy: varchar('opened_by', { length: 128 }).notNull(), resolvedBy: varchar('resolved_by', { length: 128 }), createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(), resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (t) => [uniqueIndex('reconciliation_cases_idempotency_unique').on(t.storeId, t.idempotencyKey), index('reconciliation_cases_status_idx').on(t.storeId, t.status, t.createdAt), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), check('reconciliation_case_valid', sql`${t.status} IN ('open','resolved') AND (${t.expectedAmountMinor} IS NULL OR ${t.expectedAmountMinor} >= 0) AND (${t.observedAmountMinor} IS NULL OR ${t.observedAmountMinor} >= 0)`)]);

export const invoiceDocuments = pgTable('invoice_documents', {
  id: uuid('id').defaultRandom().primaryKey(), storeId: uuid('store_id').notNull(), orderId: uuid('order_id').notNull(), refundId: uuid('refund_id'), idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(), documentType: varchar('document_type', { length: 24 }).notNull(), status: varchar('status', { length: 24 }).default('external_process').notNull(), process: varchar('process', { length: 32 }).default('manual_external_unverified').notNull(), documentNumber: varchar('document_number', { length: 100 }), documentDate: timestamp('document_date', { withTimezone: true }), externalReference: varchar('external_reference', { length: 200 }), fileReference: jsonb('file_reference').$type<Record<string, unknown>>(), currency: varchar('currency', { length: 3 }).default('TRY').notNull(), totalMinor: bigint('total_minor', { mode: 'bigint' }).notNull(), taxMinor: bigint('tax_minor', { mode: 'bigint' }).notNull(), createdBy: varchar('created_by', { length: 128 }).notNull(), createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(), issuedAt: timestamp('issued_at', { withTimezone: true }),
}, (t) => [uniqueIndex('invoice_documents_store_id_unique').on(t.storeId, t.id), uniqueIndex('invoice_documents_idempotency_unique').on(t.storeId, t.idempotencyKey), index('invoice_documents_order_idx').on(t.storeId, t.orderId, t.createdAt), foreignKey({ columns: [t.storeId, t.orderId], foreignColumns: [orders.storeId, orders.id] }), foreignKey({ columns: [t.storeId, t.refundId], foreignColumns: [refundRequests.storeId, refundRequests.id] }), check('invoice_document_valid', sql`${t.documentType} IN ('invoice','credit_note','cancellation') AND ${t.status} IN ('preparing','external_process','issued','cancelled','error') AND ${t.process} IN ('manual_external_unverified','manual_external_approved','provider') AND ${t.currency} = 'TRY' AND ${t.totalMinor} >= 0 AND ${t.taxMinor} >= 0 AND ${t.taxMinor} <= ${t.totalMinor}`)]);

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id), parentId: uuid("parent_id"),
  name: varchar("name", { length: 160 }).notNull(), slug: varchar("slug", { length: 160 }).notNull(), description: text("description").default("").notNull(),
  seoTitle: varchar("seo_title", { length: 70 }).default("").notNull(), seoDescription: varchar("seo_description", { length: 160 }).default("").notNull(),
  homeVisible: boolean("home_visible").default(false).notNull(), imageFocalX: integer("image_focal_x").default(50).notNull(), imageFocalY: integer("image_focal_y").default(50).notNull(),
  imageAssetId: uuid("image_asset_id"), imageAlt: varchar("image_alt", { length: 250 }).default("").notNull(),
  departments: jsonb("departments").$type<string[]>().default(["kadin"]).notNull(), pageMode: varchar("page_mode", { length: 8 }).default("list").notNull(), menuVisible: boolean("menu_visible").default(false).notNull(),
  status: varchar("status", { length: 16 }).default("draft").notNull(), position: integer("position").default(0).notNull(), version: integer("version").default(1).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("categories_store_id_unique").on(t.storeId, t.id), uniqueIndex("categories_store_slug_unique").on(t.storeId, t.slug), index("categories_parent_order_idx").on(t.storeId, t.parentId, t.position, t.id), foreignKey({ columns: [t.storeId, t.parentId], foreignColumns: [t.storeId, t.id] }), foreignKey({ columns: [t.storeId, t.imageAssetId], foreignColumns: [mediaAssets.storeId, mediaAssets.id] }), check("category_no_self_parent", sql`${t.parentId} IS NULL OR ${t.parentId} <> ${t.id}`), check("category_status_valid", sql`${t.status} IN ('draft','published','archived')`), check("category_version_positive", sql`${t.version} > 0`), check("category_position_valid", sql`${t.position} >= 0`) ]);
export const categoryPaths = pgTable("category_paths", { storeId: uuid("store_id").notNull(), slug: varchar("slug", { length: 160 }).notNull(), categoryId: uuid("category_id").notNull() }, (t) => [primaryKey({ columns: [t.storeId, t.slug] }), foreignKey({ columns: [t.storeId, t.categoryId], foreignColumns: [categories.storeId, categories.id] })]);
export const productCategories = pgTable("product_categories", { storeId: uuid("store_id").notNull(), productId: uuid("product_id").notNull(), categoryId: uuid("category_id").notNull(), primary: boolean("is_primary").default(false).notNull() }, (t) => [primaryKey({ columns: [t.storeId, t.productId, t.categoryId] }), uniqueIndex("product_primary_category_unique").on(t.storeId, t.productId).where(sql`${t.primary} = true`), index("product_categories_category_idx").on(t.storeId, t.categoryId, t.productId), foreignKey({ columns: [t.storeId, t.productId], foreignColumns: [products.storeId, products.id] }), foreignKey({ columns: [t.storeId, t.categoryId], foreignColumns: [categories.storeId, categories.id] })]);
export const collections = pgTable("collections", {
  id: uuid("id").primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id), name: varchar("name", { length: 160 }).notNull(), slug: varchar("slug", { length: 160 }).notNull(),
  description: text("description").default("").notNull(), seoTitle: varchar("seo_title", { length: 70 }).default("").notNull(), seoDescription: varchar("seo_description", { length: 160 }).default("").notNull(),
  imageAssetId: uuid("image_asset_id"), imageAlt: varchar("image_alt", {length: 250}).default("").notNull(), imageFocalX: integer("image_focal_x").default(50).notNull(), imageFocalY: integer("image_focal_y").default(50).notNull(), homeVisible: boolean("home_visible").default(false).notNull(), menuVisible: boolean("menu_visible").default(false).notNull(), departments: jsonb("departments").$type<string[]>().default(["kadin"]).notNull(), position: integer("position").default(0).notNull(),
  type: varchar("type", { length: 8 }).notNull(), rules: jsonb("rules").$type<Record<string, unknown>>(), status: varchar("status", { length: 16 }).default("draft").notNull(), version: integer("version").default(1).notNull(),
  evaluatedAt: timestamp("evaluated_at", { withTimezone: true }), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [foreignKey({ columns: [t.storeId, t.imageAssetId], foreignColumns: [mediaAssets.storeId, mediaAssets.id] }), uniqueIndex("collections_store_id_unique").on(t.storeId, t.id), uniqueIndex("collections_store_slug_unique").on(t.storeId, t.slug), index("collections_store_status_idx").on(t.storeId, t.status), check("collection_type_valid", sql`${t.type} IN ('manual','rule')`), check("collection_status_valid", sql`${t.status} IN ('draft','published','archived')`), check("collection_version_positive", sql`${t.version} > 0`)]);
export const collectionPaths = pgTable("collection_paths", { storeId: uuid("store_id").notNull(), slug: varchar("slug", { length: 160 }).notNull(), collectionId: uuid("collection_id").notNull() }, (t) => [primaryKey({ columns: [t.storeId, t.slug] }), foreignKey({ columns: [t.storeId, t.collectionId], foreignColumns: [collections.storeId, collections.id] })]);
export const collectionItems = pgTable("collection_items", { storeId: uuid("store_id").notNull(), collectionId: uuid("collection_id").notNull(), productId: uuid("product_id").notNull(), position: integer("position").notNull() }, (t) => [primaryKey({ columns: [t.storeId, t.collectionId, t.productId] }), uniqueIndex("collection_position_unique").on(t.storeId, t.collectionId, t.position), foreignKey({ columns: [t.storeId, t.collectionId], foreignColumns: [collections.storeId, collections.id] }), foreignKey({ columns: [t.storeId, t.productId], foreignColumns: [products.storeId, products.id] }), check("collection_item_position_valid", sql`${t.position} >= 0`)]);

export const staffSessionAssurance = pgTable("staff_session_assurance", {
  sessionId: text("session_id").primaryKey().references(() => session.id, { onDelete: "cascade" }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).defaultNow().notNull(),
  factor: varchar("factor", { length: 16 }).notNull(),
});

export const staffReauth = pgTable("staff_reauth", {
  tokenHash: text("token_hash").primaryKey(),
  sessionId: text("session_id").notNull().references(() => session.id, { onDelete: "cascade" }),
  commandHash: text("command_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
});

export const staffTotpUses = pgTable("staff_totp_uses", {
  key: text("key").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const rateLimit = pgTable("auth_rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const storefrontConfigs = pgTable("storefront_configs", {
  storeId: uuid("store_id").primaryKey().references(() => stores.id), version: integer("version").default(1).notNull(),
  draft: jsonb("draft").$type<Record<string, unknown>>().notNull(), publishedVersion: integer("published_version"), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
export const storefrontRevisions = pgTable("storefront_revisions", {
  storeId: uuid("store_id").notNull().references(() => stores.id), version: integer("version").notNull(), document: jsonb("document").$type<Record<string, unknown>>().notNull(),
  publishedBy: text("published_by").notNull(), publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.version] })]);
export const storefrontEvents = pgTable("storefront_events", {
  id: uuid("id").primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id), event: varchar("event", { length: 32 }).notNull(),
  productId: uuid("product_id"), occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("storefront_events_time_idx").on(t.storeId, t.occurredAt)]);
export type EncryptedEnvelope = { version: 1; iv: string; tag: string; ciphertext: string };
export const storeConnections = pgTable("store_connections", {
  storeId: uuid("store_id").notNull().references(() => stores.id),
  kind: varchar("kind", { length: 16 }).notNull(),
  version: integer("version").notNull(), provider: varchar("provider", { length: 32 }).notNull(),
  mode: varchar("mode", { length: 8 }).notNull(),
  publicConfig: jsonb("public_config").$type<Record<string, string>>().default({}).notNull(),
  secretEnvelope: jsonb("secret_envelope").$type<EncryptedEnvelope>(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.storeId, table.kind] }), check("connection_version_positive", sql`${table.version} > 0`), check("connection_kind_valid", sql`${table.kind} IN ('email', 'payment', 'shipping')`), check("connection_mode_valid", sql`${table.mode} IN ('local', 'test', 'live')`)]);
export const storeLogos = pgTable("store_logos", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  reference: jsonb("reference").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("store_logos_store_time_idx").on(table.storeId, table.createdAt)]);
export const integrationRequests = pgTable("integration_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id),
  kind: varchar("kind", { length: 48 }).notNull(),
  dedupeHash: text("dedupe_hash").notNull(),
  payloadHash: text("payload_hash").notNull(),
  envelope: jsonb("envelope").$type<EncryptedEnvelope>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("integration_request_dedupe_unique").on(table.storeId, table.kind, table.dedupeHash)]);

export const integrationOutbox = pgTable("integration_outbox", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").notNull().unique().references(() => integrationRequests.id),
  storeId: uuid("store_id").notNull().references(() => stores.id),
  correlationId: uuid("correlation_id").notNull(),
  kind: varchar("kind", { length: 48 }).notNull(),
  status: varchar("status", { length: 16 }).default("pending").notNull(),
  attempts: integer("attempts").default(0).notNull(),
  lastErrorCode: varchar("last_error_code", { length: 64 }),
  lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("outbox_status_valid", sql`${table.status} IN ('pending', 'processing', 'delivered', 'failed', 'review')`),
  check("outbox_attempts_valid", sql`${table.attempts} >= 0`),
  index("outbox_store_status_created_idx").on(table.storeId, table.status, table.createdAt),
]);

export const integrationEffects = pgTable("integration_effects", {
  eventId: uuid("event_id").primaryKey().references(() => integrationOutbox.id),
  providerId: varchar("provider_id", { length: 64 }).notNull(),
  receipt: text("receipt").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
});

export const catalogTransferJobs = pgTable("catalog_transfer_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  storeId: uuid("store_id").notNull().references(() => stores.id),
  kind: varchar("kind", { length: 16 }).notNull(),
  fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
  state: varchar("state", { length: 16 }).default("pending").notNull(),
  result: jsonb("result").$type<Record<string, unknown>>().default({}).notNull(),
  fileReference: jsonb("file_reference").$type<Record<string, unknown>>(),
  tokenHash: varchar("token_hash", { length: 64 }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("catalog_transfer_store_id_unique").on(t.storeId, t.id), uniqueIndex("catalog_transfer_fingerprint_unique").on(t.storeId, t.kind, t.fingerprint), index("catalog_transfer_store_time_idx").on(t.storeId, t.createdAt), check("catalog_transfer_kind_valid", sql`${t.kind} IN ('import','export')`), check("catalog_transfer_state_valid", sql`${t.state} IN ('pending','running','complete','failed')`)]);

export const catalogTransferItems = pgTable("catalog_transfer_items", {
  storeId: uuid("store_id").notNull(), jobId: uuid("job_id").notNull(), groupKey: varchar("group_key", { length: 160 }).notNull(), productId: uuid("product_id").notNull(),
  state: varchar("state", { length: 16 }).default("pending").notNull(),
  firstLine: integer("first_line").notNull(), errorCode: varchar("error_code", { length: 64 }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.jobId, t.groupKey] }), foreignKey({ columns: [t.storeId, t.jobId], foreignColumns: [catalogTransferJobs.storeId, catalogTransferJobs.id] }), check("catalog_transfer_item_state_valid", sql`${t.state} IN ('pending','complete','failed')`)]);

export const promotions = pgTable("promotions", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull().references(() => stores.id),
  name: varchar("name", { length: 160 }).notNull(), code: varchar("code", { length: 64 }), kind: varchar("kind", { length: 16 }).notNull(), status: varchar("status", { length: 16 }).default("draft").notNull(),
  version: integer("version").default(1).notNull(), rule: jsonb("rule").$type<Record<string, unknown>>().notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(), endsAt: timestamp("ends_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("promotion_store_id_unique").on(t.storeId, t.id), uniqueIndex("promotion_store_code_unique").on(t.storeId, t.code).where(sql`${t.code} IS NOT NULL`), index("promotion_store_status_idx").on(t.storeId, t.status, t.startsAt), check("promotion_kind_valid", sql`${t.kind} IN ('code','automatic')`), check("promotion_status_valid", sql`${t.status} IN ('draft','active','paused')`), check("promotion_version_valid", sql`${t.version} > 0`), check("promotion_time_valid", sql`${t.endsAt} IS NULL OR ${t.endsAt} > ${t.startsAt}`)]);
export const promotionAssignments = pgTable("promotion_assignments", {
  storeId: uuid("store_id").notNull(), promotionId: uuid("promotion_id").notNull(), customerId: uuid("customer_id").notNull(),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.promotionId, t.customerId] }), foreignKey({ columns: [t.storeId, t.promotionId], foreignColumns: [promotions.storeId, promotions.id] }), foreignKey({ columns: [t.storeId, t.customerId], foreignColumns: [customerProfiles.storeId, customerProfiles.id] })]);
export const promotionReservations = pgTable("promotion_reservations", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), promotionId: uuid("promotion_id").notNull(), customerId: uuid("customer_id"),
  sourceRef: varchar("source_ref", { length: 160 }).notNull(), status: varchar("status", { length: 16 }).default("active").notNull(),
  ruleVersion: integer("rule_version").notNull(), snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(), discountMinor: bigint("discount_minor", { mode: "bigint" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(), closedAt: timestamp("closed_at", { withTimezone: true }),
}, (t) => [uniqueIndex("promotion_reservation_store_id_unique").on(t.storeId, t.id), uniqueIndex("promotion_reservation_source_unique").on(t.storeId, t.sourceRef, t.promotionId), index("promotion_reservation_limit_idx").on(t.storeId, t.promotionId, t.status, t.expiresAt), foreignKey({ columns: [t.storeId, t.promotionId], foreignColumns: [promotions.storeId, promotions.id] }), foreignKey({ columns: [t.storeId, t.customerId], foreignColumns: [customerProfiles.storeId, customerProfiles.id] }), check("promotion_reservation_status_valid", sql`${t.status} IN ('active','committed','released','expired')`), check("promotion_reservation_amount_valid", sql`${t.discountMinor} >= 0`)]);
export const promotionUsageEvents = pgTable("promotion_usage_events", {
  id: uuid("id").defaultRandom().primaryKey(), storeId: uuid("store_id").notNull(), reservationId: uuid("reservation_id").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(), reason: varchar("reason", { length: 240 }), occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("promotion_usage_history_idx").on(t.storeId, t.reservationId, t.occurredAt), foreignKey({ columns: [t.storeId, t.reservationId], foreignColumns: [promotionReservations.storeId, promotionReservations.id] }), check("promotion_usage_kind_valid", sql`${t.kind} IN ('held','committed','released','expired','refund')`)]);

export const productSearchDocuments = pgTable("product_search_documents", { storeId:uuid("store_id").notNull(),productId:uuid("product_id").notNull(), title:text("title").notNull(), normalizedTitle:text("normalized_title").notNull(), document:text("document").notNull(), skus:jsonb("skus").$type<string[]>().default([]).notNull(),updatedAt:timestamp("updated_at",{withTimezone:true}).defaultNow().notNull() },t=>[primaryKey({columns:[t.storeId,t.productId]}),foreignKey({columns:[t.storeId,t.productId],foreignColumns:[products.storeId,products.id]}).onDelete("cascade"),index("product_search_store_idx").on(t.storeId)]);
