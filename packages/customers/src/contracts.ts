import { validateLocation } from "@cengiz/shipping/locations";
import { z } from "zod";
export const guestInput = z.object({ name: z.string().trim().min(1).max(160), email: z.email().max(254).transform((email) => email.toLowerCase()) }).strict();
export const addressInput = z.object({ id: z.uuid().optional(), label: z.string().trim().min(1).max(80), recipient: z.string().trim().min(2).max(160), phone: z.string().trim().max(32).default(""), province: z.string().trim().min(2).max(100), district: z.string().trim().min(2).max(100), line1: z.string().trim().min(5).max(300), line2: z.string().trim().max(300).default(""), postalCode: z.string().trim().max(20).default(""), isDefault: z.boolean().default(false) }).strict().superRefine(validateLocation);
export const customerCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("address.save"), address: addressInput }),
  z.object({ action: z.literal("address.delete"), id: z.uuid() }),
  z.object({ action: z.literal("guest.claim"), token: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/) }),
]);
export function consentSubject(profileId: string) { return `customer:${profileId}`; }
