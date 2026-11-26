"use strict";

const http = require("node:http");
const path = require("node:path");

const port = Number(process.env.PORT || 3000);

if (process.env.BATMANLIFE_PRELAUNCH === "0") {
  const next = require("next");
  const app = next({ dev: false, dir: path.join(__dirname, "apps", "web") });
  app.prepare().then(() => {
    const handle = app.getRequestHandler();
    http.createServer((request, response) => handle(request, response)).listen(port);
  }).catch((error) => {
    console.error("BatmanLife web startup failed", error);
    process.exitCode = 1;
  });
} else {
  http.createServer((request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    if (request.url === "/api/health") {
      response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ status: "prelaunch", service: "web" }));
      return;
    }
    response.writeHead(503, { "Content-Type": "text/html; charset=utf-8" });
    response.end("<!doctype html><html lang=\"tr\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>BatmanLife</title><style>body{font:16px Arial,sans-serif;background:#f7f4f1;color:#2c221e;display:grid;min-height:100vh;place-items:center;margin:0;text-align:center}main{padding:2rem}h1{font-size:clamp(2rem,6vw,4rem);margin:0 0 1rem}p{color:#665751}</style><main><h1>BatmanLife</h1><p>Mağazamız hazırlanıyor.</p></main></html>");
  }).listen(port);
}
