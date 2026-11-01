import { and, eq, gt, isNull } from "drizzle-orm";
import { serverEnvironment } from "@cengiz/config";
import { createDatabaseClient, stores, staffMembers, staffInvitations, user } from "@cengiz/db";
const client = createDatabaseClient("development");
try {
  const [store] = await client.db.select().from(stores).where(eq(stores.code, serverEnvironment().STORE_CODE ?? "demo-local"));
  if (!store) throw new Error("Mağaza bulunamadı");
  const members = await client.db.select({ role: staffMembers.role, status: staffMembers.status, mfa: user.twoFactorEnabled }).from(staffMembers).innerJoin(user, eq(user.id, staffMembers.userId)).where(eq(staffMembers.storeId, store.id));
  const pending = await client.db.select({ id: staffInvitations.id }).from(staffInvitations).where(and(eq(staffInvitations.storeId, store.id), isNull(staffInvitations.consumedAt), gt(staffInvitations.expiresAt, new Date())));
  console.log(JSON.stringify({ activeOwners: members.filter((member) => member.role === "owner" && member.status === "active").length, mfaEnabledStaff: members.filter((member) => member.mfa && member.status === "active").length, pendingInvitations: pending.length }, null, 2));
} finally { await client.close(); }
