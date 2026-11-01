import { mailboxSummary } from "@cengiz/integrations";
import { integrationEnvironment } from "@cengiz/integrations/runtime";
const env = integrationEnvironment();
console.log(JSON.stringify(await mailboxSummary(env.mailboxDirectory), null, 2));
console.log(`Yerel ileti HTML dosyaları: ${env.mailboxDirectory}`);
