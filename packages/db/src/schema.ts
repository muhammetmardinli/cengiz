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
