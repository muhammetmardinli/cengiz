import { paymentRuntime } from "@cengiz/checkout/payment-runtime";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) { return (await paymentRuntime()).handleCallback(request); }
