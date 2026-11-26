import { catalogRuntime } from "@cengiz/catalog/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return (await catalogRuntime()).media.handle(request);
}

export async function POST(request: Request) {
  return (await catalogRuntime()).media.handle(request);
}

export async function PATCH(request: Request) {
  return (await catalogRuntime()).media.handle(request);
}

export async function DELETE(request: Request) {
  return (await catalogRuntime()).media.handle(request);
}
