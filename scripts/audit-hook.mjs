import { appendFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

let input = "";
for await (const chunk of process.stdin) {
  input += chunk;
  if (Buffer.byteLength(input) > 1024 * 1024) throw new Error("Hook input exceeds 1 MiB.");
}
const event = JSON.parse(input);
if (!event || typeof event.toolName !== "string") throw new Error("Hook requires toolName.");
const directory = resolve(process.env.DEMO_AUDIT_DIR ?? ".demo-evidence");
await mkdir(directory, { recursive: true, mode: 0o700 });
await appendFile(resolve(directory, "tools.jsonl"), JSON.stringify({
  timestamp: new Date().toISOString(),
  toolName: event.toolName.slice(0, 100),
  source: "postToolUse"
}) + "\n", { mode: 0o600 });
process.stdout.write("{}\n");
