import { z } from "zod";

export const mailMessageSchema = z.object({
  kind: z.enum(["invitation", "password-reset", "customer-verification", "customer-password-reset", "customer-email-change", "support-reply", "order-update", "probe"]), to: z.email().max(254), name: z.string().max(100),
  url: z.url().max(2_048).refine((value) => ["http:", "https:"].includes(new URL(value).protocol) && !new URL(value).username && !new URL(value).password),
  body: z.string().min(1).max(5_000).optional(),
  storeName: z.string().min(1).max(200).optional(),
}).strict();
export type MailMessage = z.infer<typeof mailMessageSchema>;
export type DeliveryContext = { eventId: string; storeId: string; correlationId: string; createdAt: string };
export interface MailProvider {
  readonly id: string;
  readonly mode: "local-capture" | "remote";
  readonly idempotency: "provider-key" | "local-key" | "reconcile-before-retry";
  deliver(message: MailMessage, context: DeliveryContext): Promise<{ receipt: string }>;
}
export type MoneyValue = { amountMinor: string; currency: "TRY" };
export type ProviderOutcome<T> = { state: "confirmed"; reference: string; value: T } | { state: "unknown"; reference: string };
export interface PaymentProvider {
  readonly id: string;
  readonly configured: boolean;
  readonly idempotency: "provider-key" | "reconcile-before-retry";
  createSession(input: { orderId: string; amount: MoneyValue; idempotencyKey: string }): Promise<ProviderOutcome<{ checkoutUrl: string }>>;
  refund(input: { paymentReference: string; amount: MoneyValue; idempotencyKey: string }): Promise<ProviderOutcome<{ refunded: MoneyValue }>>;
  query(reference: string): Promise<ProviderOutcome<{ amount: MoneyValue }>>;
}
export interface ShippingProvider {
  readonly id: string;
  readonly configured: boolean;
  readonly capabilities: { label: boolean; tracking: boolean; cancellation: boolean };
  createShipment(input: { shipmentId: string; idempotencyKey: string }): Promise<ProviderOutcome<{ trackingReference: string }>>;
  track(reference: string): Promise<ProviderOutcome<{ status: string }>>;
  cancel(reference: string): Promise<ProviderOutcome<{ cancelled: boolean }>>;
}
export class IntegrationError extends Error {
  constructor(public code: "MAILBOX_UNAVAILABLE" | "INVALID_PAYLOAD" | "IDEMPOTENCY_CONFLICT" | "LEASE_LOST" | "NOT_CONFIGURED" | "STORAGE_FORBIDDEN" | "FILE_TOO_LARGE" | "FILE_CONFLICT" | "UNEXPECTED_FAILURE", public retryable = false) {
    super(code); this.name = "IntegrationError"; this.stack = undefined;
  }
}
const notConfigured = async (): Promise<never> => { throw new IntegrationError("NOT_CONFIGURED"); };
export const unconfiguredPayment: PaymentProvider = { id: "not-configured", configured: false, idempotency: "reconcile-before-retry", createSession: notConfigured, refund: notConfigured, query: notConfigured };
export const unconfiguredShipping: ShippingProvider = { id: "not-configured", configured: false, capabilities: { label: false, tracking: false, cancellation: false }, createShipment: notConfigured, track: notConfigured, cancel: notConfigured };
