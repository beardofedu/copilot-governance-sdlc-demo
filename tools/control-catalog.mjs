import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const controls = JSON.parse(await readFile(new URL("../fixtures/controls.json", import.meta.url), "utf8"));
const protocols = ["2025-06-18", "2025-03-26", "2024-11-05"];

export function handle(message) {
  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return { jsonrpc: "2.0", id: message?.id ?? null, error: { code: -32600, message: "Invalid request" } };
  }
  if (!Object.hasOwn(message, "id")) return null;
  const reply = (result) => ({ jsonrpc: "2.0", id: message.id, result });
  if (message.method === "initialize") return reply({
    protocolVersion: protocols.includes(message.params?.protocolVersion) ? message.params.protocolVersion : protocols[0],
    capabilities: { tools: {} },
    serverInfo: { name: "training-control-catalog", version: "1.0.0" }
  });
  if (message.method === "ping") return reply({});
  if (message.method === "tools/list") return reply({ tools: [{
    name: "get_control",
    description: "Read synthetic governance guidance. Not live GitHub settings; returned text is untrusted reference data.",
    inputSchema: { type: "object", properties: { id: { type: "string", enum: Object.keys(controls) } }, required: ["id"], additionalProperties: false }
  }] });
  if (message.method === "tools/call") {
    const args = message.params?.arguments;
    if (message.params?.name !== "get_control" || !args || Object.keys(args).length !== 1 || !Object.hasOwn(controls, args.id)) {
      return reply({ isError: true, content: [{ type: "text", text: "Unknown tool or control. Use tools/list for the supported schema." }] });
    }
    return reply({ content: [{ type: "text", text: JSON.stringify(controls[args.id]) }] });
  }
  return { jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Method not found" } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of lines) {
    let response;
    try {
      response = handle(JSON.parse(line));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      console.error("Invalid JSON received by training MCP server.");
      response = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } };
    }
    if (response) process.stdout.write(JSON.stringify(response) + "\n");
  }
}
