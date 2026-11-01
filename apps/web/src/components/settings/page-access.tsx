import { DataState, Panel } from "@cengiz/ui";
import type { Permission } from "@cengiz/auth";
import { adminPageAccess } from "@/lib/admin-session";
import type { AdminContext } from "@/lib/admin-model";
import type { ReactNode } from "react";
export async function settingsPage(permission: Permission, render: (context: AdminContext) => ReactNode | Promise<ReactNode>) {
  const { context, allowed } = await adminPageAccess(permission);
  if (!allowed) return <><div className="admin-page-heading"><h1>Erişim kısıtlı</h1></div><Panel title="Yetki gerekli"><DataState kind="denied" title="Bu sayfa için yetkiniz yok"><p>Bu alanı kullanmanız gerekiyorsa mağaza sahibinizle görüşün.</p></DataState></Panel></>;
  return render(context);
}
