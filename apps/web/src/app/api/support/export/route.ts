import { z } from "zod";
import { staffRuntime } from "@cengiz/auth/runtime";
import { exportPrivacyData } from "@/lib/support-admin";
export const runtime = "nodejs";
export async function GET(request: Request) {
  let context;
  try { context = await (await staffRuntime()).panelContext(new Headers(request.headers)); }
  catch { return Response.json({ error: "UNAUTHORIZED" }, { status: 401 }); }
  if (!context.permissions.includes("customers.export")) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
  try {
    const data = await exportPrivacyData(context, id.data);
    return new Response(JSON.stringify(data), { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="privacy-${id.data}.json"`, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } });
  } catch { return Response.json({ error: "REQUEST_NOT_FOUND" }, { status: 404 }); }
}
