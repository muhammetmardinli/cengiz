import { z } from "zod";
const quantity = z.number().int().min(0).max(1_000_000_000);
export const stockQuerySchema = z.object({ q: z.string().trim().max(100).default(""), filter: z.enum(["all", "low", "out", "reserved"]).default("all"), page: z.coerce.number().int().min(1).max(100_000).default(1), size: z.coerce.number().int().min(1).max(50).default(25) }).strict();
export const stockCommandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("stock.adjust"), variantId: z.uuid(), expectedVersion: z.number().int().positive(), kind: z.enum(["add", "remove", "count", "quarantine", "release_quarantine"]), quantity, reason: z.string().trim().min(5).max(500) }).strict().refine((value) => value.kind === "count" || value.quantity > 0, { path: ["quantity"], message: "Bu işlem için miktar sıfırdan büyük olmalı." }),
  z.object({ action: z.literal("stock.threshold"), variantId: z.uuid(), expectedVersion: z.number().int().positive(), quantity }).strict(),
]);
export const reserveCommandSchema = z.object({ reservationId: z.uuid(), sourceRef: z.string().trim().min(3).max(160), expiresAt: z.date(), items: z.array(z.object({ variantId: z.uuid(), quantity: quantity.min(1) }).strict()).min(1).max(100).refine((items) => new Set(items.map((item) => item.variantId)).size === items.length) }).strict();
export type StockCommand = z.infer<typeof stockCommandSchema>;
export type ReserveCommand = z.infer<typeof reserveCommandSchema>;
export type StockRow = { variantId: string; productId: string; productTitle: string; sku: string; values: string[]; active: boolean; physical: number; unsellable: number; reserved: number; available: number; lowThreshold: number; version: number };
export type StockList = { items: StockRow[]; total: number; query: z.infer<typeof stockQuerySchema> };
