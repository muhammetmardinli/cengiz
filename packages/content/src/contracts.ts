import { z } from "zod";

export const legalKeys = ["preliminary_information", "distance_contract", "privacy_notice", "marketing_notice", "cookie_notice"] as const;
export const documentInput = z.object({ kind: z.enum(["page", "legal"]), key: z.string().min(2).max(160).regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/), title: z.string().trim().min(2).max(200), body: z.string().max(100_000),seoTitle:z.string().trim().max(70).default(""),seoDescription:z.string().trim().max(160).default("") }).superRefine((value, ctx) => {
  if (value.kind === "legal" && !legalKeys.includes(value.key as typeof legalKeys[number])) ctx.addIssue({ code: "custom", path: ["key"], message: "Bilinmeyen sözleşme türü" });
});
export const documentCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), id: z.uuid().optional(), version: z.number().int().positive().optional(), document: documentInput }),
  z.object({ action: z.literal("publish"), id: z.uuid(), version: z.number().int().positive(), reviewedAt: z.iso.datetime({ offset: true }), effectiveAt: z.iso.datetime({ offset: true }) }),
  z.object({action:z.literal("visibility"),id:z.uuid(),version:z.number().int().positive(),publicationEnabled:z.boolean(),footerVisible:z.boolean(),checkoutVisible:z.boolean(),label:z.string().trim().max(100),position:z.number().int().min(0).max(999)}).strict(),
  z.object({ action: z.literal("navigation"), documentId: z.uuid(), label: z.string().trim().min(2).max(100), position: z.number().int().min(0).max(999), published: z.boolean() }),
]);
export const consentInput = z.object({ subjectRef: z.string().min(8).max(160), checkoutRef: z.string().min(8).max(160).optional(), purpose: z.enum(["disclosure", "contract", "marketing", "analytics", "cookies"]), channel: z.enum(["web", "email", "sms"]), decision: z.enum(["accepted", "rejected", "withdrawn", "seen"]), documentRevisionId: z.uuid().optional(), evidenceRef: z.string().min(8).max(160) }).superRefine((value, ctx) => {
  if (value.purpose === "contract" && value.decision === "seen") ctx.addIssue({ code: "custom", message: "Sözleşme açıkça teyit edilmelidir" });
  if (value.purpose === "disclosure" && value.decision !== "seen") ctx.addIssue({ code: "custom", message: "Aydınlatma onay değil, gösterim kaydıdır" });
  if ((value.decision === "accepted" || value.decision === "seen") && !value.documentRevisionId) ctx.addIssue({ code: "custom", message: "Gösterilen metin sürümü zorunlu" });
});

/** Content is plain text. Remove HTML tags and script blocks before storing. */
export function cleanText(input: string) {
  const text = input.replace(/<\s*(script|style|iframe)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "").replace(/<[^>]*>/g, "").trim();
  if (/(?:javascript|data|vbscript)\s*:/i.test(text) || /https?:\/\//i.test(text) && /http:\/\//i.test(text)) throw new Error("UNSAFE_LINK");
  return text;
}
export function publicPagePath(key: string) { return `/sayfa/${key}`; }
