import { and, eq, lte } from "drizzle-orm";
import { createDatabaseClient, stores, promotionReservations, promotionUsageEvents } from "@cengiz/db";
/** Worker and checkout may call concurrently; store lock and active predicate make each expiry one-use. */
export async function expirePromotionDue(client: ReturnType<typeof createDatabaseClient>, storeId: string, now = new Date(), limit = 50) {
  return client.db.transaction(async (tx) => {
    await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, storeId)).for("update");
    const due = await tx.select().from(promotionReservations).where(and(eq(promotionReservations.storeId, storeId), eq(promotionReservations.status, "active"), lte(promotionReservations.expiresAt, now))).limit(limit).for("update");
    for (const row of due) {
      await tx.update(promotionReservations).set({ status: "expired", closedAt: now }).where(and(eq(promotionReservations.id, row.id), eq(promotionReservations.status, "active")));
      await tx.insert(promotionUsageEvents).values({ storeId, reservationId: row.id, kind: "expired" });
    }
    return due.length;
  });
}
