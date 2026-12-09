import { readdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

async function check(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if ([".git", "node_modules", ".demo-evidence"].includes(entry.name)) continue;
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) await check(path);
    else if (/\.(js|mjs)$/.test(path)) {
      const result = spawnSync(process.execPath, ["--check", path], { stdio: "inherit" });
      if (result.error) throw result.error;
      if (result.status !== 0) throw new Error(`Syntax check failed: ${path}`);
    } else if (path.endsWith(".json")) {
      JSON.parse(await readFile(path, "utf8"));
    }
  }
}
await check(".");
console.log("JavaScript syntax and JSON checks passed.");
