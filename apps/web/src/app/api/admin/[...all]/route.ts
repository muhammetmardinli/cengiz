import { staffRuntime } from "@cengiz/auth/runtime";
export const runtime = "nodejs";
async function handle(request: Request) { return (await staffRuntime()).handleAdmin(request); }
export const POST = handle;
export const GET = handle;
