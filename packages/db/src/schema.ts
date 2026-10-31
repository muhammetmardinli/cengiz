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
} from "drizzle-orm/pg-core";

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
  },
  (table) => [index("audit_events_store_time_idx").on(table.storeId, table.occurredAt, table.id)],
);
