import { contentRuntime } from "@cengiz/content/runtime";
export const runtime = "nodejs";
export async function GET(request: Request) { return (await contentRuntime()).handle(request); }
export async function POST(request: Request) { return (await contentRuntime()).handle(request); }
