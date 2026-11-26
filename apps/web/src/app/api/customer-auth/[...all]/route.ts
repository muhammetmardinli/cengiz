import { customerRuntime } from "@cengiz/customers/runtime";
export const runtime = "nodejs";
export async function GET(request: Request) { const response=await (await customerRuntime()).handleAuth(request);if(request.headers.get("accept")?.includes("text/html")&&response.status>=400)return Response.redirect(new URL("/dogrulama?durum=gecersiz",request.url),303);return response; }
export async function POST(request: Request) { return (await customerRuntime()).handleAuth(request); }
