import { and, eq } from "drizzle-orm";
import { AccessError } from "@cengiz/auth";
import { createDatabaseClient, promotionReservations, promotionUsageEvents, stores } from "@cengiz/db";

type Client = ReturnType<typeof createDatabaseClient>;
class PromotionSettlementError extends AccessError { constructor(code: string, status = 400) { super(code, status); } }
export function createPromotionSettlementService({ client, storeId }: { client: Client; storeId: string }) {
  async function settle(sourceRef: string, kind: "commit" | "release" | "refund", reason: string) {
    if (!/^[\w:-]{8,160}$/.test(sourceRef) || reason.length > 240) throw new PromotionSettlementError("INVALID_INPUT");
    return client.db.transaction(async (tx) => {
      await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
      const rows = await tx.select().from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), eq(promotionReservations.sourceRef, sourceRef))).for("update");
      if (!rows.length) throw new PromotionSettlementError("RESERVATION_NOT_FOUND", 404);
      for (const row of rows) {
        if (kind === "refund") {
          if (row.status !== "committed") throw new PromotionSettlementError("REFUND_REQUIRES_COMMIT", 409);
          const [already] = await tx.select().from(promotionUsageEvents).where(and(eq(promotionUsageEvents.storeId, storeId), eq(promotionUsageEvents.reservationId, row.id), eq(promotionUsageEvents.kind, "refund"))).limit(1);
          if (!already) await tx.insert(promotionUsageEvents).values({ storeId, reservationId: row.id, kind: "refund", reason });
          continue;
        }
        if (row.status === (kind === "commit" ? "committed" : "released")) continue;
        if (row.status !== "active" || kind === "commit" && row.expiresAt <= new Date()) throw new PromotionSettlementError("RESERVATION_CLOSED", 409);
        await tx.update(promotionReservations).set({ status: kind === "commit" ? "committed" : "released", closedAt: new Date() }).where(eq(promotionReservations.id, row.id));
        await tx.insert(promotionUsageEvents).values({ storeId, reservationId: row.id, kind: kind === "commit" ? "committed" : "released", reason });
      }
      return rows.length;
    });
  }
  return { settle };
}
