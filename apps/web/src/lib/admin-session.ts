import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AccessError, type Permission } from "@cengiz/auth";
import { staffRuntime } from "@cengiz/auth/runtime";
import type { AdminContext } from "./admin-model";

export const adminContext = cache(async (): Promise<AdminContext> => {
  let context: AdminContext | undefined;
  try { context = await (await staffRuntime()).panelContext(new Headers(await headers())); }
  catch (error) { if (!(error instanceof AccessError)) throw error; }
  if (!context) redirect("/yonetim/giris");
  return context;
});
export async function adminPageAccess(permission: Permission) {
  const context = await adminContext();
  return { context, allowed: context.permissions.includes(permission) };
}
