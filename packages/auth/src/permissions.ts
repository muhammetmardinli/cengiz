export const permissionNames = [
  "operations.read", "orders.prepare", "products.read", "products.write", "products.export", "stock.adjust",
  "finance.read", "finance.manage", "cost.read", "campaigns.manage", "returns.review", "returns.receive",
  "refund.issue", "customers.read", "customers.write", "customers.export", "content.publish", "staff.manage",
  "roles.manage", "providers.manage", "support.grant", "audit.read",
] as const;
export type Permission = typeof permissionNames[number];
export type StaffRole = "owner" | "admin" | "manager" | "employee";
const defaults: Record<StaffRole, readonly Permission[]> = {
  owner: permissionNames,
  admin: ["operations.read", "orders.prepare", "products.read", "products.write", "products.export", "stock.adjust", "finance.read", "campaigns.manage", "returns.review", "customers.read", "customers.write", "content.publish", "audit.read"],
  manager: ["operations.read", "orders.prepare", "products.read", "products.write", "stock.adjust", "returns.review", "customers.read"],
  employee: ["operations.read", "orders.prepare", "products.read", "returns.receive"],
};
const optional: Record<StaffRole, readonly Permission[]> = {
  owner: [], admin: ["finance.manage", "cost.read", "refund.issue", "customers.export", "staff.manage"],
  manager: ["campaigns.manage", "content.publish"], employee: [],
};
export function permissionsFor(role: StaffRole, additions: readonly string[] = []) {
  if (!defaults[role] || additions.some((value) => !optional[role].includes(value as Permission))) throw new Error("INVALID_PERMISSIONS");
  return new Set<Permission>([...defaults[role], ...additions as Permission[]]);
}
export const roleNames = ["owner", "admin", "manager", "employee"] as const;
export const roleDefinitions = Object.fromEntries(roleNames.map((role) => [role, { defaults: [...defaults[role]], optional: [...optional[role]] }])) as Record<StaffRole, { defaults: Permission[]; optional: Permission[] }>;
