export const notificationLabels = { order: "Yeni sipariş", payment: "Ödeme", cancellation: "İptal", support: "Destek", return: "Ürün iadesi", refund: "Para iadesi", privacy: "Hak talebi", stock: "Stok", delivery: "Sistem / teslim" } as const;
export type NotificationKind = keyof typeof notificationLabels;
export type AdminNotification = { id: string; kind: NotificationKind; priority: "info" | "attention" | "critical"; title: string; message: string; href: string; revision: number; occurredAt: string; read: boolean; resolved: boolean };
export type NotificationFeed = { items: AdminNotification[]; total: number; unreadCount: number; page: number; pageSize: number; lowStockThreshold: number; canSetThreshold: boolean };
