import { customerRuntime } from "@cengiz/customers/runtime";
export const runtime = "nodejs";
export async function GET(request: Request) { return (await customerRuntime()).handleProfile(request); }
export async function POST(request: Request) { return (await customerRuntime()).handleProfile(request); }
