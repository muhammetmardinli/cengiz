import { headers } from "next/headers";
import { contentRuntime } from "@cengiz/content/runtime";
import { settingsPage } from "@/components/settings/page-access";
import { ContentScreen } from "@/components/content/content-screen";
export const metadata = { title: "İçerik ve sözleşmeler" };
export default async function Page() {
  return settingsPage("content.publish", async () => {
    const initial = await (await contentRuntime()).list(new Headers(await headers()));
    return <ContentScreen initial={initial} />;
  });
}
