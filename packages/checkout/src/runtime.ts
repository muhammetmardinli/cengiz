import { and, eq } from "drizzle-orm";
import { serverEnvironment } from "@cengiz/config";
import { storeConfigVersions, createDatabaseClient, stores } from "@cengiz/db";
import { initialStoreSettings, storeSettingsSchema } from "@cengiz/config/store";
import { catalogRuntime } from "@cengiz/catalog/runtime";
import { promotionRuntime } from "@cengiz/promotions/runtime";
import { calculateShippingQuote } from "@cengiz/shipping";
import { createCheckoutService, CheckoutError } from "./service";

let instance: Promise<ReturnType<typeof createCheckoutService>> | undefined;
export function checkoutRuntime() {
  instance ??= (async () => {
    const env = serverEnvironment();
    const client = createDatabaseClient("development");
    try {
      const [store] = await client.db.select({ id: stores.id, configVersion: stores.configVersion }).from(stores).where(eq(stores.code, env.STORE_CODE!));
      if (!store) throw new Error("STORE_NOT_CONFIGURED");
      const catalog = await catalogRuntime();
      const promotions = await promotionRuntime();
      return createCheckoutService({
        client,
        storeId: store.id,
        reservations: {
          reserveStock: (input) => catalog.inventory.reserve(input),
          releaseStock: (reservationId) => catalog.inventory.release(reservationId),
          quoteShipping: async (input) => {
            const [currentStore] = await client.db.select({ configVersion: stores.configVersion }).from(stores).where(eq(stores.id, store.id));
            if (!currentStore) throw new Error("STORE_NOT_CONFIGURED");
            const [config] = await client.db.select({ public: storeConfigVersions.publicSettings, private: storeConfigVersions.privateSettings }).from(storeConfigVersions).where(and(eq(storeConfigVersions.storeId, store.id), eq(storeConfigVersions.version, currentStore.configVersion)));
            const settings = config ? storeSettingsSchema.parse({ ...(config.public ?? {}), ...(config.private ?? {}), name: env.STORE_CODE, shipping: config.private?.shipping }) : initialStoreSettings(env.STORE_CODE!, env.APP_ORIGIN!);
            const calculate=()=>calculateShippingQuote({
              address: { country: "TR", province: input.address.province, district: input.address.district, postalCode: input.address.postalCode, addressLine1: input.address.line1 },
              eligibilityRules: settings.shipping.eligibilityRules,
              tariff: settings.shipping.tariff,
              merchandiseSubtotalMinor: input.merchandiseSubtotalMinor,
              items: input.items,
            });
            let quote;try{quote=calculate();}catch(e){if(e instanceof RangeError)throw new CheckoutError(e.message.startsWith("Adres uygun değil")?"SHIPPING_ADDRESS_UNSUPPORTED":"SHIPPING_QUOTE_UNAVAILABLE",e.message.startsWith("Adres uygun değil")?422:503);throw e;}
            return { shippingMinor: quote.shippingMinor, shippingTaxBasisPoints: 0, snapshot: { ...quote, storeConfigVersion: currentStore.configVersion } };
          },
          quotePromotions: (input) => promotions.quoteForCheckout(input),
          reservePromotions: (sourceRef, input, ttlSeconds, expected) => promotions.reserveForCheckout(sourceRef, input, ttlSeconds, expected),
          releasePromotions: (sourceRef) => promotions.settle(sourceRef, "release", "Checkout stok veya kampanya rezervasyonu başarısız oldu."),
        },
      });
    } catch (error) {
      await client.close();
      throw error;
    }
  })().catch((error: unknown) => { instance = undefined; throw error; });
  return instance;
}
