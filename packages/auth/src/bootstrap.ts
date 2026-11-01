import { staffRuntime, closeStaffRuntime } from "./runtime";
const emailIndex = process.argv.indexOf("--email");
const nameIndex = process.argv.indexOf("--name");
if (emailIndex < 0 || nameIndex < 0) throw new Error('Kullanım: npm run auth:bootstrap -- --email adres --name "Görünen Ad"');
try {
  const service = await staffRuntime();
  await service.bootstrapOwner({ email: process.argv[emailIndex + 1], name: process.argv[nameIndex + 1] });
  console.log("Sahip daveti kuyruğa alındı. npm run worker açıkken ileti korunan local-data/mailbox klasörüne yazılır; parola ve MFA'yı yerel giriş ekranında belirleyin.");
} finally { await closeStaffRuntime(); }
