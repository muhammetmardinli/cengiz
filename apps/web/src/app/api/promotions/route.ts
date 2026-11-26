import { promotionRuntime } from "@cengiz/promotions/runtime";
export const runtime = "nodejs";
export async function GET(request: Request) { return (await promotionRuntime()).handle(request); }
export async function POST(request: Request) { return (await promotionRuntime()).handle(request); }
