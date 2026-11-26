import { catalogRuntime } from "@cengiz/catalog/runtime";
export const runtime = "nodejs";
export async function GET(request: Request) { const runtime = await catalogRuntime(); if (new URL(request.url).pathname === "/api/catalog/visible") { try { return Response.json(await runtime.grouping.publicCatalogue(Object.fromEntries(new URL(request.url).searchParams)), { headers: { "cache-control": "no-store" } }); } catch { return Response.json({ error: "INVALID_QUERY" }, { status: 400 }); } } return runtime.handle(request); }
export async function POST(request: Request) { return (await catalogRuntime()).handle(request); }
