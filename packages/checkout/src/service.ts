import { isDeepStrictEqual } from "node:util";
import { and, eq, sql } from "drizzle-orm";
import { calculateQuote } from "@cengiz/commerce";
import { createDatabaseClient, cartItems, carts, checkoutIntents, checkoutQuotes, contentDocuments, contentRevisions, inventoryBalances, productVariants, products, stores, taxClasses, variantPrices } from "@cengiz/db";
import { beginCheckoutSchema, cartCommandSchema, quoteInputSchema, type CartOwner, type CheckoutAddress } from "./contracts";

type Client = ReturnType<typeof createDatabaseClient>;
type Tx = Parameters<Parameters<Client["db"]["transaction"]>[0]>[0];
export class CheckoutError extends Error { constructor(public code: string, public status = 409) { super(code); } }
const hashToken = async (value: string) => {
  const data = new TextEncoder().encode(value); const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};
function encodeQuote(value: ReturnType<typeof calculateQuote>) {
  return {
    currency: value.currency, taxMode: value.taxMode, payableMinor: value.payableMinor.toString(),
    shippingMinor: value.shippingMinor.toString(), shippingDiscountMinor: value.shippingDiscountMinor.toString(), shippingTaxMinor: value.shippingTaxMinor.toString(),
    lines: value.lines.map((line) => ({ ...line, grossMinor: line.grossMinor.toString(), discountMinor: line.discountMinor.toString(), payableMinor: line.payableMinor.toString(), taxMinor: line.taxMinor.toString(), refundableUnitsMinor: line.refundableUnitsMinor.map(String) })),
  };
}
type ReservationAdapters = {
  reserveStock?: (input: { reservationId: string; sourceRef: string; expiresAt: Date; items: { variantId: string; quantity: number }[] }) => Promise<{ status: string }>;
  quoteShipping?: (input: { address: CheckoutAddress; merchandiseSubtotalMinor: string; items: { variantId: string; quantity: number; weightGrams: number | null; lengthMm: number | null; widthMm: number | null; heightMm: number | null }[] }) => Promise<{ shippingMinor: string; shippingTaxBasisPoints: number; snapshot: Record<string, unknown> }>;
  quotePromotions?: (input: { variants: { variantId: string; quantity: number }[]; shippingMinor: string; shippingTaxBasisPoints: number; customerId: string | null; code?: string }) => Promise<{ quote: ReturnType<typeof calculateQuote>; applied: { id: string; version: number; amountMinor: bigint; category: string }[]; reasons: { id: string; reason: string }[] }>;
  reservePromotions?: (sourceRef: string, input: { variants: { variantId: string; quantity: number }[]; shippingMinor: string; shippingTaxBasisPoints: number; customerId: string | null; code?: string }, ttlSeconds: number, expectedQuote?: Record<string,unknown>) => Promise<unknown>;
  releasePromotions?: (sourceRef: string) => Promise<unknown>;
  releaseStock?: (reservationId: string) => Promise<unknown>;
};
export function createCheckoutService({ client, storeId, reservations = {} }: { client: Client; storeId: string; reservations?: ReservationAdapters }) {
  async function create(owner: CartOwner) {
    const parsed = cartCommandSchema.parse({ action: "create", owner });
    const guestTokenHash = parsed.owner.kind === "guest" ? await hashToken(parsed.owner.token) : null;
    const scope=and(eq(carts.storeId,storeId),eq(carts.status,"active"),parsed.owner.kind==="guest"?eq(carts.guestTokenHash,guestTokenHash!):eq(carts.customerId,parsed.owner.customerId));
    const [active]=await client.db.select({id:carts.id,version:carts.version,expiresAt:carts.expiresAt}).from(carts).where(scope);
    if(active&&active.expiresAt>new Date())return {id:active.id,version:active.version};
    return client.db.transaction(async tx => {
      await tx.select({id:stores.id}).from(stores).where(eq(stores.id,storeId)).for("update");
      const [existing] = await tx.select().from(carts).where(and(eq(carts.storeId, storeId), eq(carts.status, "active"), parsed.owner.kind === "guest" ? eq(carts.guestTokenHash, guestTokenHash!) : eq(carts.customerId, parsed.owner.customerId)));
      if (existing && existing.expiresAt > new Date()) return { id: existing.id, version: existing.version };
      if (existing) await tx.update(carts).set({status:"expired"}).where(eq(carts.id,existing.id));
      const [row] = await tx.insert(carts).values({ storeId, customerId: parsed.owner.kind === "customer" ? parsed.owner.customerId : null, guestTokenHash, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }).returning({ id: carts.id, version: carts.version });
      return row;
    });
  }
  async function load(tx: Tx, cartId: string, owner: CartOwner, allowConverted = false) {
    const [cart] = await tx.select().from(carts).where(and(eq(carts.storeId, storeId), eq(carts.id, cartId), owner.kind === "guest" ? eq(carts.guestTokenHash, await hashToken(owner.token)) : eq(carts.customerId, owner.customerId))).for("update");
    if (!cart) throw new CheckoutError("CART_NOT_FOUND", 404);
    if (!allowConverted && (cart.status !== "active" || cart.expiresAt <= new Date())) throw new CheckoutError("CART_EXPIRED", 409);
    return cart;
  }
  async function mutate(input: unknown) {
    const command = cartCommandSchema.parse(input);
    if (command.action === "create") return create(command.owner);
    return client.db.transaction(async (tx) => {
      await tx.select({id:stores.id}).from(stores).where(eq(stores.id,storeId)).for("update");
      const cart = await load(tx, command.cartId, command.owner);
      if (cart.version !== command.version) throw new CheckoutError("STALE_CART", 409);
      const [pending] = await tx.select({id:checkoutIntents.id}).from(checkoutIntents).where(and(eq(checkoutIntents.storeId,storeId),eq(checkoutIntents.cartId,cart.id),sql`${checkoutIntents.status} IN ('started','reserved')`));
      if(pending) throw new CheckoutError("CHECKOUT_IN_PROGRESS");
      if (command.action === "remove") await tx.delete(cartItems).where(and(eq(cartItems.storeId, storeId), eq(cartItems.cartId, cart.id), eq(cartItems.variantId, command.variantId)));
      else {
        const [current] = await tx.select().from(cartItems).where(and(eq(cartItems.storeId, storeId), eq(cartItems.cartId, cart.id), eq(cartItems.variantId, command.item.variantId)));
        const quantity = command.action === "add" ? (current?.quantity ?? 0) + command.item.quantity : command.item.quantity;
        if(!current){const [size]=await tx.select({n:sql<number>`count(*)::int`}).from(cartItems).where(and(eq(cartItems.storeId,storeId),eq(cartItems.cartId,cart.id)));if(size.n>=100)throw new CheckoutError("CART_LINE_LIMIT",400);}
        if (quantity > 1000) throw new CheckoutError("QUANTITY_LIMIT", 400);
        await tx.insert(cartItems).values({ storeId, cartId: cart.id, variantId: command.item.variantId, quantity }).onConflictDoUpdate({ target: [cartItems.storeId, cartItems.cartId, cartItems.variantId], set: { quantity, updatedAt: new Date() } });
      }
      const [updated] = await tx.update(carts).set({ version: cart.version + 1, updatedAt: new Date() }).where(and(eq(carts.storeId, storeId), eq(carts.id, cart.id), eq(carts.version, command.version))).returning({ id: carts.id, version: carts.version });
      return updated;
    });
  }
  async function get(cartId: string, owner: CartOwner) {
    return client.db.transaction(async (tx) => {
      const cart = await load(tx, cartId, owner);
      const items = await tx.select({ variantId: cartItems.variantId, quantity: cartItems.quantity }).from(cartItems).where(and(eq(cartItems.storeId, storeId), eq(cartItems.cartId, cart.id)));
      return { id: cart.id, version: cart.version, currency: cart.currency, expiresAt: cart.expiresAt.toISOString(), items };
    });
  }
  async function quoteRows(tx:Tx,cartId:string){
    return tx.select({ item: cartItems, variant: productVariants, product: products, price: variantPrices.amountMinor, tax: taxClasses.basisPoints, available: sql<number>`coalesce(${inventoryBalances.physical},0) - coalesce(${inventoryBalances.unsellable},0) - coalesce(${inventoryBalances.reserved},0)` }).from(cartItems).innerJoin(productVariants, and(eq(productVariants.storeId, storeId), eq(productVariants.id, cartItems.variantId))).innerJoin(products, and(eq(products.storeId, storeId), eq(products.id, productVariants.productId))).innerJoin(variantPrices, and(eq(variantPrices.storeId, storeId), eq(variantPrices.variantId, productVariants.id))).innerJoin(taxClasses, and(eq(taxClasses.storeId, storeId), eq(taxClasses.id, products.taxClassId))).leftJoin(inventoryBalances, and(eq(inventoryBalances.storeId, storeId), eq(inventoryBalances.variantId, productVariants.id))).where(and(eq(cartItems.storeId, storeId), eq(cartItems.cartId, cartId)));
  }
  async function quote(input: unknown) {
    const value = quoteInputSchema.parse(input);
    const {cart,rows}=await client.db.transaction(async (tx) => {
      const cart = await load(tx, value.cartId, value.owner);
      if (cart.version !== value.version) throw new CheckoutError("STALE_CART", 409);
      const rows = await quoteRows(tx,cart.id);
      if (!rows.length) throw new CheckoutError("CART_EMPTY", 400);
      if (rows.some((row) => row.product.status !== "published" || !row.variant.active || row.variant.retired || row.available < row.item.quantity)) throw new CheckoutError("CART_CHANGED", 409);
      return {cart,rows};
    });
      const variants = rows.map((row) => ({ variantId: row.item.variantId, quantity: row.item.quantity }));
      const merchandiseLines = rows.map((row) => ({ id: row.item.variantId, quantity: row.item.quantity, unitMinor: row.price, taxBasisPoints: row.tax }));
      const promotionBase = { variants, shippingMinor: "0", shippingTaxBasisPoints: 0, customerId: cart.customerId, ...(value.code ? { code: value.code } : {}) };
      const beforeShipping = reservations.quotePromotions ? (await reservations.quotePromotions(promotionBase)).quote : calculateQuote({ currency: "TRY", taxMode: "inclusive", lines: merchandiseLines, discount: { kind: "none" }, shippingMinor: 0n, shippingTaxBasisPoints: 0, shippingDiscountMinor: 0n });
      const discountedMerchandiseMinor = beforeShipping.lines.reduce((sum, line) => sum + line.payableMinor, 0n);
      if (!reservations.quoteShipping) throw new CheckoutError("SHIPPING_QUOTE_UNAVAILABLE", 503);
      const shipping = await reservations.quoteShipping({ address: value.address, merchandiseSubtotalMinor: discountedMerchandiseMinor.toString(), items: rows.map((row) => ({ variantId: row.item.variantId, quantity: row.item.quantity, weightGrams: row.variant.weightGrams, lengthMm: row.variant.lengthMm, widthMm: row.variant.widthMm, heightMm: row.variant.heightMm })) });
      const promotionInput = { ...promotionBase, shippingMinor: shipping.shippingMinor, shippingTaxBasisPoints: shipping.shippingTaxBasisPoints };
      const promoted = reservations.quotePromotions ? await reservations.quotePromotions(promotionInput) : null;
      const calculated = promoted?.quote ?? calculateQuote({ currency: "TRY", taxMode: "inclusive", lines: merchandiseLines, discount: { kind: "none" }, shippingMinor: BigInt(shipping.shippingMinor), shippingTaxBasisPoints: shipping.shippingTaxBasisPoints, shippingDiscountMinor: 0n });
      const expiresAt = new Date(Date.now() + value.expiresInSeconds * 1000);
      return client.db.transaction(async tx=>{
      const fresh=await load(tx,value.cartId,value.owner);
      if(fresh.version!==value.version)throw new CheckoutError("STALE_CART",409);
      const latest=await quoteRows(tx,fresh.id);
      const signature=(items:typeof rows)=>items.map(r=>({id:r.variant.id,quantity:r.item.quantity,price:String(r.price),tax:r.tax,title:r.product.title,sku:r.variant.sku,active:r.variant.active,retired:r.variant.retired,status:r.product.status})).sort((a,b)=>a.id.localeCompare(b.id));
      if(!isDeepStrictEqual(signature(rows),signature(latest))||latest.some(r=>r.available<r.item.quantity))throw new CheckoutError("CART_CHANGED",409);
      const [saved] = await tx.insert(checkoutQuotes).values({ storeId, cartId: cart.id, cartVersion: cart.version, snapshot: { cartVersion: cart.version, address: value.address, code: value.code ?? null, pricing: rows.map((row) => ({ variantId: row.variant.id, quantity: row.item.quantity, priceMinor: row.price.toString(), taxBasisPoints: row.tax, title: row.product.title, sku: row.variant.sku })).sort((a,b) => a.variantId.localeCompare(b.variantId)), ...encodeQuote(calculated), shipping: shipping.snapshot, promotionInput, promotions: promoted ? { applied: promoted.applied.map((item) => ({ ...item, amountMinor: item.amountMinor.toString() })), reasons: promoted.reasons } : null }, payableMinor: calculated.payableMinor, expiresAt }).returning({ id: checkoutQuotes.id, expiresAt: checkoutQuotes.expiresAt });
      return { id: saved.id, cartId: cart.id, cartVersion: cart.version, expiresAt: saved.expiresAt.toISOString(), quote: encodeQuote(calculated) };
    });
  }
  async function begin(input: unknown) {
    const value = beginCheckoutSchema.parse(input);
    const quote = await client.db.transaction(async (tx) => {
      const [currentStore] = await tx.select({ id: stores.id, configVersion: stores.configVersion }).from(stores).where(eq(stores.id, storeId)).for("update");
      if (!currentStore) throw new CheckoutError("STORE_NOT_FOUND", 404);
      const cart = await load(tx, value.cartId, value.owner, true);
      const [existing] = await tx.select().from(checkoutIntents).where(and(eq(checkoutIntents.storeId, storeId), eq(checkoutIntents.idempotencyKey, value.idempotencyKey)));
      const requestedSnapshot = { address: value.address, consents: value.consents, cartId: value.cartId, quoteId: value.quoteId };
      if (existing) {
        const stored = { address: existing.snapshot.address, consents: existing.snapshot.consents, cartId: existing.cartId, quoteId: existing.quoteId };
        if (!isDeepStrictEqual(stored, requestedSnapshot)) throw new CheckoutError("IDEMPOTENCY_CONFLICT", 409);
        return { intent: existing, cart: null };
      }
      if(cart.status!=="active" || cart.expiresAt<=new Date()) throw new CheckoutError("CART_EXPIRED");
      const [pending] = await tx.select({id:checkoutIntents.id}).from(checkoutIntents).where(and(eq(checkoutIntents.storeId,storeId),eq(checkoutIntents.cartId,cart.id),sql`${checkoutIntents.status} IN ('started','reserved')`));
      if(pending) throw new CheckoutError("CHECKOUT_IN_PROGRESS");
      const [row] = await tx.select().from(checkoutQuotes).where(and(eq(checkoutQuotes.storeId, storeId), eq(checkoutQuotes.id, value.quoteId), eq(checkoutQuotes.cartId, cart.id))).for("update");
      if (!row || row.status !== "active" || row.expiresAt <= new Date()) throw new CheckoutError("QUOTE_EXPIRED", 409);
      if (row.snapshot && typeof row.snapshot === "object" && "cartVersion" in row.snapshot && row.snapshot.cartVersion !== cart.version) throw new CheckoutError("STALE_QUOTE", 409);
      if (row.snapshot && typeof row.snapshot === "object" && (!isDeepStrictEqual(row.snapshot.address, value.address))) throw new CheckoutError("STALE_QUOTE", 409);
      const shippingSnapshot = row.snapshot?.shipping;
      if (!shippingSnapshot || typeof shippingSnapshot !== "object" || !("storeConfigVersion" in shippingSnapshot) || shippingSnapshot.storeConfigVersion !== currentStore.configVersion) throw new CheckoutError("STALE_QUOTE", 409);
      const pricing = await tx.select({ variantId: productVariants.id, quantity: cartItems.quantity, priceMinor: variantPrices.amountMinor, taxBasisPoints: taxClasses.basisPoints, title: products.title, sku: productVariants.sku, productStatus: products.status, variantActive: productVariants.active, variantRetired: productVariants.retired }).from(cartItems).innerJoin(productVariants, and(eq(productVariants.storeId, storeId), eq(productVariants.id, cartItems.variantId))).innerJoin(products, and(eq(products.storeId, storeId), eq(products.id, productVariants.productId))).innerJoin(variantPrices, and(eq(variantPrices.storeId, storeId), eq(variantPrices.variantId, productVariants.id))).innerJoin(taxClasses, and(eq(taxClasses.storeId, storeId), eq(taxClasses.id, products.taxClassId))).where(and(eq(cartItems.storeId, storeId), eq(cartItems.cartId, cart.id)));
      const currentPricing = pricing.map((item) => ({ variantId: item.variantId, quantity: item.quantity, priceMinor: item.priceMinor.toString(), taxBasisPoints: item.taxBasisPoints, title: item.title, sku: item.sku })).sort((a,b) => a.variantId.localeCompare(b.variantId));
      if (pricing.some((item) => item.productStatus !== "published" || !item.variantActive || item.variantRetired) || !isDeepStrictEqual(currentPricing, row.snapshot?.pricing)) throw new CheckoutError("STALE_QUOTE", 409);
      for (const consent of value.consents) {
        const key = consent.purpose === "disclosure" ? "preliminary_information" : "distance_contract";
        const [published] = await tx.select({ revisionId: contentRevisions.id }).from(contentDocuments).innerJoin(contentRevisions, and(eq(contentRevisions.storeId, storeId), eq(contentRevisions.documentId, contentDocuments.id))).where(and(eq(contentDocuments.storeId, storeId), eq(contentDocuments.kind, "legal"), eq(contentDocuments.key, key), eq(contentDocuments.publicationEnabled,true), eq(contentDocuments.checkoutVisible,true),sql`${contentDocuments.publishedRevisionId} IS NOT NULL`, sql`${contentRevisions.effectiveAt} <= now()`)).orderBy(sql`${contentRevisions.effectiveAt} DESC,${contentRevisions.version} DESC`).limit(1);
        if (published?.revisionId!==consent.revisionId) throw new CheckoutError("LEGAL_REVISION_CHANGED", 409);
      }
      const promotionInput = row.snapshot && typeof row.snapshot === "object" && "promotionInput" in row.snapshot ? row.snapshot.promotionInput : null;
      const [intent] = await tx.insert(checkoutIntents).values({ storeId, cartId: cart.id, quoteId: row.id, idempotencyKey: value.idempotencyKey, snapshot: { address: value.address, consents: value.consents, promotionInput, expectedQuote:Object.fromEntries(["currency","taxMode","payableMinor","shippingMinor","shippingDiscountMinor","shippingTaxMinor","lines"].map(k=>[k,row.snapshot[k]])),items: currentPricing.map(p=>({variantId:p.variantId,quantity:p.quantity})) } }).returning();
      return { intent, cart };
    });
    if (!quote.cart) return quote.intent;
    const sourceRef = `checkout:${quote.intent.id}`;
    const reservationId = quote.intent.id;
    let promotionReserved = false;
    try {
      if (!reservations.reserveStock) throw new CheckoutError("STOCK_RESERVATION_UNAVAILABLE", 503);
      const items = quote.intent.snapshot.items as {variantId:string;quantity:number}[];
      const stock = await reservations.reserveStock({ reservationId, sourceRef, expiresAt: new Date(Date.now() + 15 * 60_000), items });
      if (stock.status !== "active") throw new CheckoutError("STOCK_RESERVATION_FAILED", 409);
      const snapshot = quote.intent.snapshot;
      const promotionInput = snapshot && typeof snapshot === "object" && "promotionInput" in snapshot ? snapshot.promotionInput : null;
      if (reservations.reservePromotions && promotionInput) {
        await reservations.reservePromotions(sourceRef, promotionInput as Parameters<NonNullable<ReservationAdapters["reservePromotions"]>>[1], 900, snapshot.expectedQuote as Record<string,unknown>|undefined);
        promotionReserved = true;
      }
      const [updated] = await client.db.update(checkoutIntents).set({ status: "reserved", stockReservationId: reservationId, promotionSourceRef: sourceRef, updatedAt: new Date() }).where(and(eq(checkoutIntents.storeId, storeId), eq(checkoutIntents.id, quote.intent.id))).returning();
      return updated;
    } catch (error) {
      await reservations.releaseStock?.(reservationId);
      if (promotionReserved) await reservations.releasePromotions?.(sourceRef);
      await client.db.update(checkoutIntents).set({ status: "failed", updatedAt: new Date() }).where(and(eq(checkoutIntents.storeId, storeId), eq(checkoutIntents.id, quote.intent.id)));
      throw error;
    }
  }
  return { create, get, mutate, quote, begin };
}
