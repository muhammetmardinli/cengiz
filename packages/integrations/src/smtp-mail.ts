import { and, eq } from "drizzle-orm";
import nodemailer from "nodemailer";
import { z } from "zod";
import { createDatabaseClient, storeConnections } from "@cengiz/db";
import { decryptPayload } from "./crypto";
import { IntegrationError, mailMessageSchema, type MailProvider } from "./contracts";

type DatabaseClient = ReturnType<typeof createDatabaseClient>;

export function smtpMailbox(options: { client: DatabaseClient; encryptionKey: string }): MailProvider {
  return {
    id: "smtp",
    mode: "remote",
    idempotency: "provider-key",
    async deliver(input, context) {
      const message = mailMessageSchema.parse(input);
      z.uuid().parse(context.storeId);
      z.uuid().parse(context.eventId);
      const [connection] = await options.client.db.select().from(storeConnections).where(and(eq(storeConnections.storeId, context.storeId), eq(storeConnections.kind, "email"))).limit(1);
      if (!connection || connection.provider !== "smtp" || connection.mode === "local") throw new IntegrationError("NOT_CONFIGURED");
      const config = z.object({
        sender: z.email().max(254),
        host: z.string().trim().min(1).max(253),
        port: z.enum(["25", "465", "587"]),
        username: z.string().trim().min(1).max(254),
      }).parse(connection.publicConfig);
      if (!connection.secretEnvelope) throw new IntegrationError("NOT_CONFIGURED");
      const secret = z.object({ password: z.string().min(1).max(2048) }).parse(
        decryptPayload(options.encryptionKey, `${context.storeId}:connection:email:${connection.version}`, connection.secretEnvelope),
      );
      const transport = nodemailer.createTransport({
        host: config.host,
        port: Number(config.port),
        secure: Number(config.port) === 465,
        auth: { user: config.username, pass: secret.password },
        tls: { servername: config.host },
      });
      const title = message.kind === "customer-verification" ? "E-posta adresinizi doğrulayın"
        : message.kind === "password-reset" || message.kind === "customer-password-reset" ? "Parolanızı yenileyin"
        : message.kind === "invitation" ? "İlk parolanızı oluşturun"
        : message.storeName ? `${message.storeName} bildirimi` : "Mağaza bildirimi";
      const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
      try {
        const sent = await transport.sendMail({
          from: config.sender,
          to: message.to,
          subject: title,
          text: `${message.name}\n\n${message.body ?? ""}\n\n${message.url}`,
          html: `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>${escape(title)}</title><body style="font:16px Arial,sans-serif;max-width:600px;margin:40px auto"><h1>${escape(title)}</h1><p>${escape(message.name)}</p>${message.body ? `<p style="white-space:pre-wrap">${escape(message.body)}</p>` : ""}<p><a href="${escape(message.url)}">Bağlantıyı aç</a></p></body></html>`,
          headers: { "X-Cengiz-Event": context.eventId, "X-Cengiz-Store": context.storeId },
        });
        return { receipt: sent.messageId || context.eventId };
      } catch (error) {
        const text = error instanceof Error ? error.message : "";
        throw /auth|credential|login|535/i.test(text)
          ? new IntegrationError("NOT_CONFIGURED")
          : new IntegrationError("MAILBOX_UNAVAILABLE", true);
      } finally {
        transport.close();
      }
    },
  };
}
