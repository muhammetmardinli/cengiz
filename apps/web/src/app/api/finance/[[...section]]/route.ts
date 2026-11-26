import { financeRuntime } from "@cengiz/checkout/finance-runtime";
async function handle(request: Request) { return (await financeRuntime()).handle(request); }
export const GET = handle;
export const POST = handle;
export const PUT = handle;
