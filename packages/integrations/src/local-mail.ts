import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { writeImmutable } from "./atomic-file";
import { IntegrationError, mailMessageSchema, type MailProvider } from "./contracts";

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
export function localMailbox(directory: string): MailProvider {
  return {
    id: "local-mailbox", mode: "local-capture", idempotency: "local-key",
    async deliver(input, context) {
      const message = mailMessageSchema.parse(input); z.uuid().parse(context.eventId); z.uuid().parse(context.storeId);
      const record = JSON.stringify({ ...message, ...context, providerId: "local-mailbox", mode: "local-capture" }, null, 2);
      const title = message.kind === "invitation" ? "İlk parolanızı oluşturun" : message.kind === "password-reset" || message.kind === "customer-password-reset" ? "Parolanızı yenileyin" : message.kind === "customer-verification" ? "E-posta adresinizi doğrulayın" : message.kind === "customer-email-change" ? "E-posta değişikliğini onaylayın" : message.kind === "support-reply" ? "Destek talebinize yanıt" : message.kind === "order-update" ? "Siparişinizle ilgili güncelleme" : "Yerel teslim denemesi";
      const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>${title}</title><body style="font:16px Arial;max-width:600px;margin:60px auto;padding:24px">${message.storeName ? `<p>${escapeHtml(message.storeName)}</p>` : ""}<h1>${title}</h1><p>${escapeHtml(message.name)}</p>${message.body ? `<p style="white-space:pre-wrap">${escapeHtml(message.body)}</p>` : ""}<p>Bu ileti yalnız yerel geliştirme posta kutusunda yakalandı.</p><a href="${escapeHtml(message.url)}">Mağazayı görüntüle</a><p>Bu bağlantıyı ve dosyayı paylaşmayın.</p></body></html>`;
      try {
        await writeImmutable(join(directory, `${context.eventId}.json`), Buffer.from(record));
        await writeImmutable(join(directory, `${context.eventId}.html`), Buffer.from(html));
        return { receipt: context.eventId };
      } catch (error) { if (error instanceof IntegrationError) throw error; throw new IntegrationError("MAILBOX_UNAVAILABLE", true); }
    },
  };
}

export async function mailboxSummary(directory: string) {
  const names = await readdir(directory).catch(() => [] as string[]);
  const summaries = [];
  for (const name of names.filter((entry) => /^[a-f0-9-]{36}\.json$/.test(entry)).sort().slice(-100)) {
    const data = JSON.parse(await readFile(join(directory, name), "utf8")) as { to: string; kind: string; eventId: string; createdAt: string };
    summaries.push({ id: data.eventId, kind: data.kind, recipient: `${data.to.slice(0, 1)}***@${data.to.split("@")[1]}`, createdAt: data.createdAt });
  }
  return summaries;
}
