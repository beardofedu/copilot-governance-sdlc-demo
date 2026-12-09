import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildDashboard, ValidationError } from "./dashboard.js";
import { buildGovernance } from "./governance.js";

const pages = {
  "/": new URL("../public/index.html", import.meta.url),
  "/governance": new URL("../public/governance.html", import.meta.url)
};
const DASHBOARD_PARAMETERS = new Set(["team", "releaseDate"]);

function json(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

function dashboardOptions(searchParams) {
  const options = {};
  for (const name of new Set(searchParams.keys())) {
    if (!DASHBOARD_PARAMETERS.has(name)) throw new ValidationError("Unknown query parameter.");
    const values = searchParams.getAll(name);
    if (values.length !== 1) throw new ValidationError("Provide each query parameter once.");
    options[name] = values[0];
  }
  return options;
}

export function createApp() {
  return createServer(async (request, response) => {
    try {
      const { pathname, searchParams } = new URL(request.url, "http://localhost");
      const routes = ["/", "/governance", "/health", "/api/dashboard", "/api/governance"];
      if (!routes.includes(pathname)) return json(response, 404, { error: "Not found." });
      if (request.method !== "GET") {
        response.setHeader("Allow", "GET");
        return json(response, 405, { error: "Use GET." });
      }
      if (pathname === "/health") {
        return json(response, 200, { status: "ok", service: "governed-release-demo" });
      }
      if (pages[pathname]) {
        const html = await readFile(pages[pathname]);
        response.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
          "X-Content-Type-Options": "nosniff"
        });
        return response.end(html);
      }
      if (pathname === "/api/governance") {
        if ([...searchParams.keys()].length) throw new ValidationError("This endpoint takes no query parameters.");
        return json(response, 200, buildGovernance());
      }
      return json(response, 200, buildDashboard(dashboardOptions(searchParams)));
    } catch (error) {
      if (error instanceof ValidationError) return json(response, 400, { error: error.message });
      console.error("Request failed:", error.message);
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
