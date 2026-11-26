import { headers } from "next/headers";
import { promotionRuntime } from "@cengiz/promotions/runtime";
import { settingsPage } from "@/components/settings/page-access";
import { PromotionScreen } from "@/components/promotions/promotion-screen";
export const metadata = { title: "İndirimler" };
type Props = { searchParams: Promise<{ id?: string }> };
export default async function Page({ searchParams }: Props) {
  return settingsPage("campaigns.manage", async () => {
    const service = await promotionRuntime(); const h = new Headers(await headers()); const query = await searchParams;
    const [initial, options, selected] = await Promise.all([service.list(h), service.options(h), query.id ? service.detail(h, query.id) : Promise.resolve(null)]);
    return <PromotionScreen initial={initial} options={options} selected={selected} />;
  });
}
