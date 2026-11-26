import {cleanSnippet} from "@/lib/seo-contracts";
import { notFound } from "next/navigation";
import { contentRuntime } from "@cengiz/content/runtime";
import { StoreServerShell } from "@/components/storefront/server";
import { storeIdentity } from "@/lib/storefront";
export const dynamic="force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({params}:Props){const slug=(await params).slug,page=await(await contentRuntime()).publicPage(slug),store=await storeIdentity();const title=page?.seoTitle||page?.title||"Sayfa bulunamadı",description=cleanSnippet(page?.seoDescription||page?.text||""),url=store.origin+"/sayfa/"+slug;return {title:{absolute:title},description,alternates:{canonical:url},openGraph:{title,description,url,locale:"tr_TR",siteName:store.name,type:"website"},robots:{index:store.indexingEnabled&&!!page,follow:!!page}};}
export default async function Page({ params }: Props) {
  const page = await (await contentRuntime()).publicPage((await params).slug); if (!page) notFound();
  return <StoreServerShell><main id="sf-main" className="sf-container sf-content-page"><h1>{page.title}</h1><div className="public-content-text">{page.text}</div></main></StoreServerShell>;
}
