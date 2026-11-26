import { orderRuntime } from '@cengiz/checkout/order-runtime';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) { return (await orderRuntime()).handle(request); }
export async function POST(request: Request) { return (await orderRuntime()).handle(request); }
