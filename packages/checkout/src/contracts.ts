import { validateLocation } from "@cengiz/shipping/locations";
import { z } from "zod";

export const cartOwnerSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("guest"), token: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/) }).strict(),
  z.object({ kind: z.literal("customer"), customerId: z.uuid() }).strict(),
]);
export const cartItemSchema = z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(1000) }).strict();
export const cartCommandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), owner: cartOwnerSchema }).strict(),
  z.object({ action: z.literal("add"), cartId: z.uuid(), version: z.number().int().positive(), owner: cartOwnerSchema, item: cartItemSchema }).strict(),
  z.object({ action: z.literal("set"), cartId: z.uuid(), version: z.number().int().positive(), owner: cartOwnerSchema, item: cartItemSchema }).strict(),
  z.object({ action: z.literal("remove"), cartId: z.uuid(), version: z.number().int().positive(), owner: cartOwnerSchema, variantId: z.uuid() }).strict(),
]);
export type CartOwner = z.infer<typeof cartOwnerSchema>;
export type CartCommand = z.infer<typeof cartCommandSchema>;
export const checkoutAddressSchema = z.object({
  recipient: z.string().trim().min(2).max(160), phone: z.string().trim().min(5).max(32),
  province: z.string().trim().min(2).max(100), district: z.string().trim().min(2).max(100),
  line1: z.string().trim().min(5).max(300), line2: z.string().trim().max(300).default(""),
  postalCode: z.string().trim().max(20).default(""),
}).strict().superRefine(validateLocation);
export type CheckoutAddress = z.infer<typeof checkoutAddressSchema>;
export const quoteInputSchema = z.object({
  cartId: z.uuid(), owner: cartOwnerSchema, version: z.number().int().positive(),
  address: checkoutAddressSchema, code: z.string().trim().max(64).optional(),
  expiresInSeconds: z.number().int().min(60).max(1800).default(900),
}).strict();
export type QuoteInput = z.infer<typeof quoteInputSchema>;
export const checkoutConsentSchema = z.object({
  purpose: z.enum(["disclosure", "contract"]), revisionId: z.uuid(), decision: z.literal("accepted"),
  evidenceRef: z.string().trim().min(8).max(160),
}).strict();
export const beginCheckoutSchema = z.object({
  action: z.literal("begin"), idempotencyKey: z.string().trim().regex(/^[A-Za-z0-9:_-]{8,160}$/),
  cartId: z.uuid(), quoteId: z.uuid(), owner: cartOwnerSchema, address: checkoutAddressSchema,
  consents: z.array(checkoutConsentSchema).min(2).max(2),
}).strict().superRefine((value, ctx) => {
  const purposes = new Set(value.consents.map((consent) => consent.purpose));
  for (const purpose of ["disclosure", "contract"] as const) if (!purposes.has(purpose)) ctx.addIssue({ code: "custom", message: `${purpose} teyidi zorunlu`, path: ["consents"] });
});
export type BeginCheckoutInput = z.infer<typeof beginCheckoutSchema>;
