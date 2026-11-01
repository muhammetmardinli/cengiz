import { settingsRuntime } from "@cengiz/settings/runtime";
export const runtime = "nodejs";
async function handle(request: Request) { return (await settingsRuntime()).handle(request); }
export const GET = handle;
export const POST = handle;
