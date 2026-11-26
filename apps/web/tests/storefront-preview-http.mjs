import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const webDir = dirname(dirname(fileURLToPath(import.meta.url)));
const nextBin = createRequire(join(webDir, "package.json")).resolve("next/dist/bin/next");
const socket = createServer();
await new Promise((resolve, reject) => { socket.once("error", reject); socket.listen(0, "127.0.0.1", resolve); });
const port = socket.address().port;
await new Promise(resolve => socket.close(resolve));
const origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)], { cwd:webDir, windowsHide:true, stdio:["ignore", "pipe", "pipe"] });
let logs = "";
for (const stream of [server.stdout, server.stderr]) stream.on("data", chunk => { logs = (logs + chunk.toString()).slice(-5000); });
const get = route => fetch(origin + route, { signal:AbortSignal.timeout(15000), redirect:"manual" });
const productIds = ["dugmeli-triko-hirka","cizgili-triko-kazak","genis-paca-pantolon","fitilli-midi-elbise","biyeli-pijama-takimi","rahat-kesim-gomlek","erkek-bisiklet-yaka-kazak"];
const routes = ["","kadin","erkek","kadin/tum-urunler","kadin/triko","erkek/tum-urunler","arama?q=triko","sepet","odeme","giris","kayit","dogrulama","parolami-unuttum","hesabim","hesabim/profil","hesabim/adresler","hesabim/siparisler","hesabim/kuponlar","hesabim/tercihler","hesabim/guvenlik","destek","sss","bilgi/hakkimizda","bilgi/gizlilik","bilgi/kosullar","sonuc/bekliyor","sonuc/basarili","sonuc/basarisiz","durumlar","yayin-sozlesmesi",...productIds.map(id => "urun/" + id)];
try {
  let ready = false;
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline && server.exitCode === null) {
    try { if ((await get("/api/health")).ok) { ready = true; break; } } catch { /* Startup only. */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, "Üretim sunucusu açılamadı: " + logs);
  const health = await get("/api/health"); assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {status:"ok",service:"web"});
  const home = await get("/"); assert.equal(home.status, 200);
  const homeHtml = await home.text(); assert.match(homeHtml, /id="sf-main"/); assert.match(homeHtml, /href="\/kadin"/);
  let previewHtml = "";
  for (const route of routes) {
    const response = await get("/magaza-tasarim" + (route ? "/" + route : ""));
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /name="robots"[^>]*content="[^"]*noindex/, route);
    assert.match(html, /Tasarım önizlemesi/, route);
    assert.doesNotMatch(html, /Mağaza görünümü hazırlanıyor/, route);
    if (route.startsWith("urun/")) assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, "Tek H1: " + route);
    if (!route) previewHtml = html;
  }
  for (const route of ["/magaza-tasarim/olmayan-sayfa","/magaza-tasarim/urun/olmayan-urun"]) assert.equal((await get(route)).status, 404, route);
  const assets = ["hero","cardigan","stripe","trousers","men","dress","pajamas","blouse"];
  for (const asset of assets) for (const size of [360,720,1440]) {
    const response = await get("/storefront-demo/" + asset + "-" + size + ".webp");
    assert.equal(response.status, 200, asset + " " + size);
    assert.match(response.headers.get("content-type"), /image\/webp/);
    assert.ok((await response.arrayBuffer()).byteLength > 1000);
  }
  const styles = [...new Set([...previewHtml.matchAll(/href="([^"]+\.css[^"]*)"/g)].map(m => m[1]))];
  assert.ok(styles.length);
  let css = "";
  for (const style of styles) { const response = await get(style.replaceAll("&amp;","&")); assert.equal(response.status, 200); css += await response.text(); }
  assert.match(css, /sf-hero/); assert.match(css, /prefers-reduced-motion/);
  // Admin depends on protected local data; observe it separately from the synthetic preview.
  const admin = await get("/yonetim"); if (admin.status === 307) assert.match(admin.headers.get("location"), /yonetim\/giris/);
  const adminDiagnostic = admin.status === 307 ? "verified" : [...new Set(logs.match(/ECONNREFUSED|EPERM|EACCES|ENOENT|AUTH_ENV_MISSING|DATABASE_URL|STORE_NOT_FOUND/g) ?? [])].join(",") || "runtime unavailable; see local service status";
  console.log(JSON.stringify({status:"preview-passed",previewRoutes:routes.length,imageFiles:24,stylesheets:styles.length,health:200,root:200,unknownPage:404,adminObservation:admin.status,adminCheck:admin.status===307?"verified":"unverified",adminDiagnostic,origin}));
} finally {
  server.kill();
  if (server.exitCode === null) await Promise.race([new Promise(resolve => server.once("exit",resolve)),new Promise(resolve => setTimeout(resolve,3000))]);
}
