import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { assessChange, ValidationError } from "./policy.js";

const page = new URL("../public/index.html", import.meta.url);
const MAX_BODY_BYTES = 8192;

function json(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

export function createApp() {
  return createServer(async (request, response) => {
    try {
      if (request.method === "GET" && request.url === "/health") {
        return json(response, 200, { status: "ok", service: "governed-release-demo" });
      }
      if (request.method === "GET" && request.url === "/") {
        const html = await readFile(page);
        response.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
          "X-Content-Type-Options": "nosniff"
        });
        return response.end(html);
      }
      if (request.url !== "/api/assessments") return json(response, 404, { error: "Not found." });
      if (request.method !== "POST") {
        response.setHeader("Allow", "POST");
        return json(response, 405, { error: "Use POST." });
      }
      if (request.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
        return json(response, 415, { error: "Use application/json." });
      }
      let size = 0;
      const chunks = [];
      for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          json(response, 413, { error: "Request exceeds 8192 bytes." });
          request.resume();
          return;
        }
        chunks.push(chunk);
      }
      let input;
      try {
        input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return json(response, 400, { error: "Malformed JSON." });
      }
      return json(response, 200, assessChange(input));
    } catch (error) {
      if (error instanceof ValidationError) return json(response, 400, { error: error.message });
      console.error("Request failed:", error);
      if (!response.headersSent) json(response, 500, { error: "Internal server error." });
      else response.destroy();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be 1-65535.");
  const server = createApp();
  server.on("error", (error) => {
    console.error("Server failed:", error.message);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => console.log(`Demo ready: http://127.0.0.1:${port}`));
}
