import { z } from "zod";
import { staffRuntime } from "@cengiz/auth/runtime";
import { anonymizeGuest, createPrivacyRequest, createSupportTicket, markNotificationRead, notificationOverview, postSupportMessage, setPrivacyStatus, setSupportStatus, supportOverview, withdrawMarketing } from "@/lib/support-admin";

export const runtime = "nodejs";
async function contextFor(request: Request) {
  try { return await (await staffRuntime()).panelContext(new Headers(request.headers)); } catch { return null; }
}
const uuid = z.uuid();
const command = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), profileId: uuid, orderId: uuid.optional(), subject: z.string().trim().min(3).max(160), body: z.string().trim().min(1).max(5000) }),
  z.object({ action: z.literal("message"), ticketId: uuid, kind: z.enum(["reply", "note"]), body: z.string().trim().min(1).max(5000) }),
  z.object({ action: z.literal("status"), ticketId: uuid, status: z.enum(["open", "resolved"]) }),
  z.object({ action: z.literal("read"), kind: z.enum(["support", "privacy", "delivery"]), id: uuid }),
  z.object({ action: z.literal("privacy"), id: uuid, status: z.enum(["reviewing", "resolved"]) }),
  z.object({ action: z.literal("withdraw"), profileId: uuid }),
  z.object({ action: z.literal("privacy-create"), profileId: uuid }),
  z.object({ action: z.literal("anonymize"), id: uuid }),
]);
export async function GET(request: Request) {
  const context = await contextFor(request);
  if (!context) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!context.permissions.includes("customers.read")) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const type = new URL(request.url).searchParams.get("type");
  return Response.json(type === "notifications" ? await notificationOverview(context) : await supportOverview(context), { headers: { "cache-control": "private, no-store" } });
}
export async function POST(request: Request) {
  const context = await contextFor(request);
  if (!context) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!context.permissions.includes("customers.read")) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  if (new URL(request.url).origin !== request.headers.get("origin")) return Response.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  const parsed = command.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
  const value = parsed.data;
  if (value.action !== "read" && !context.permissions.includes("customers.write")) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  if (value.action === "read" && value.kind === "delivery" && !context.permissions.includes("providers.manage")) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    if (value.action === "create") return Response.json({ id: await createSupportTicket(context, value) });
    if (value.action === "message") return Response.json({ id: await postSupportMessage(context, value) });
    if (value.action === "status") await setSupportStatus(context, value.ticketId, value.status);
    if (value.action === "read") await markNotificationRead(context, value.kind, value.id);
    if (value.action === "privacy") await setPrivacyStatus(context, value.id, value.status);
    if (value.action === "withdraw") await withdrawMarketing(context, value.profileId);
    if (value.action === "privacy-create") return Response.json({ id: await createPrivacyRequest(context, value.profileId) });
    if (value.action === "anonymize") await anonymizeGuest(context, value.id);
    return Response.json({ ok: true });
  } catch (error) {
    const known = new Set(["CUSTOMER_NOT_FOUND", "ORDER_OWNER_MISMATCH", "TICKET_NOT_FOUND", "TICKET_RESOLVED", "RECIPIENT_NOT_FOUND", "REPLY_DAILY_LIMIT", "REPLY_NOT_DELIVERED", "NOTIFICATION_NOT_FOUND", "REQUEST_NOT_FOUND", "REQUEST_NOT_ACTIVE", "GUEST_ONLY", "ORDER_RETENTION_REVIEW_REQUIRED", "SUPPORT_RETENTION_REVIEW_REQUIRED"]);
    const code = error instanceof Error && known.has(error.message) ? error.message : "OPERATION_FAILED";
    return Response.json({ error: code }, { status: code === "OPERATION_FAILED" ? 500 : 400 });
  }
}
