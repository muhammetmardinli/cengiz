import { tsImport } from "tsx/esm/api";
import http from "node:http";

const port = Number(process.env.PORT || 3002);
http.createServer((_request, response) => {
  response.setHeader("content-type", "application/json");
  response.setHeader("cache-control", "private, no-store");
  response.end(JSON.stringify({ status: "ok", service: "worker" }));
}).listen(port);

await tsImport("./apps/worker/src/main.ts", import.meta.url);
