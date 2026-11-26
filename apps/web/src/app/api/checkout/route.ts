import { checkoutRuntime } from "@cengiz/checkout/runtime";
import { CheckoutError } from "@cengiz/checkout";
import { customerRuntime } from "@cengiz/customers/runtime";
import { cartOwnerSchema } from "@cengiz/checkout/contracts";
import { ZodError } from "zod";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "ORIGIN_FORBIDDEN" }, { status: 403 });
    const body = await request.json() as { action?: string; [key: string]: unknown };
    const ownerInput = body.action === "mutate" ? (body.command as Record<string, unknown> | undefined)?.owner : body.action === "quote" || body.action === "begin" ? (body.input as Record<string, unknown> | undefined)?.owner : body.owner;
    const owner = cartOwnerSchema.parse(ownerInput);
    if (owner.kind === "customer") {
      try {
        const profile = await (await customerRuntime()).memberProfile(request.headers);
        if (profile.id !== owner.customerId) return Response.json({ error: "OWNER_FORBIDDEN" }, { status: 403 });
      } catch { return Response.json({ error: "AUTHENTICATION_REQUIRED" }, { status: 401 }); }
    }
    const service = await checkoutRuntime();
    if (body.action === "create") return Response.json(await service.create(cartOwnerSchema.parse(body.owner)));
    if (body.action === "get") return Response.json(await service.get(String(body.cartId), cartOwnerSchema.parse(body.owner)));
    if (body.action === "mutate") return Response.json(await service.mutate(body.command));
    if (body.action === "quote") return Response.json(await service.quote(body.input));
    if (body.action === "begin") return Response.json(await service.begin(body.input));
    return Response.json({ error: "INVALID_ACTION" }, { status: 400 });
  } catch (error) {
    if (error instanceof CheckoutError) return Response.json({ error: error.code }, { status: error.status });
    if (error instanceof ZodError) return Response.json({ error: "INVALID_INPUT", details: error.flatten() }, { status: 400 });
    console.error("Checkout API failed", error);
    return Response.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
