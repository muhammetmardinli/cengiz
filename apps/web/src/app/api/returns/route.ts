import { returnRuntime } from "@cengiz/checkout/return-runtime";
import { returnFailure } from "@cengiz/checkout/returns";

export async function GET(request: Request) {
  try { const url = new URL(request.url); return Response.json(await (await returnRuntime()).detail(request.headers, String(url.searchParams.get("orderId") ?? "")), { headers: { "cache-control": "private, no-store" } }); }
  catch (error) { const failure = returnFailure(error); return Response.json({ error: failure?.code ?? "INTERNAL_ERROR" }, { status: failure?.status ?? 500 }); }
}
export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "ORIGIN_FORBIDDEN" }, { status: 403 });
    const text = await request.text(); if (text.length > 32_768) return Response.json({ error: "BODY_TOO_LARGE" }, { status: 413 }); const body = JSON.parse(text) as Record<string, unknown>; const service = await returnRuntime();
    const result = body.action === "order.cancel" ? await service.cancel(request.headers, String(body.orderId ?? ""), body.reason) : body.action === "return.request" ? await service.requestReturn(request.headers, body.input) : body.action === "return.review" ? await service.reviewReturn(request.headers, body.input) : body.action === "return.receive" ? await service.receiveReturn(request.headers, String(body.returnId ?? "")) : body.action === "return.resolve" ? await service.resolveReturn(request.headers, body.input) : body.action === "refund.request" ? await service.requestRefund(request.headers, body.command, String(body.reauthToken ?? "")) : body.action === "refund.result" ? await service.recordRefundResult(request.headers, body.input) : (() => { throw Object.assign(new Error("INVALID_ACTION"), { code: "INVALID_ACTION", status: 400 }); })();
    return Response.json(result);
  } catch (error) { const failure = returnFailure(error); if (failure) return Response.json({ error: failure.code }, { status: failure.status }); if (error && typeof error === "object" && "code" in error && "status" in error) return Response.json({ error: String(error.code) }, { status: Number(error.status) }); console.error("Return API failed", error); return Response.json({ error: "INTERNAL_ERROR" }, { status: 500 }); }
}
