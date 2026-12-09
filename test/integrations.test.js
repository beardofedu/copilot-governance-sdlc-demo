import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handle } from "../tools/control-catalog.mjs";

test("MCP catalog negotiates and exposes only static known controls", () => {
  const request = (method, params) => handle({ jsonrpc: "2.0", id: 1, method, params });
  assert.equal(request("initialize", { protocolVersion: "2025-06-18" }).result.protocolVersion, "2025-06-18");
  assert.equal(request("tools/list").result.tools[0].name, "get_control");
  const result = request("tools/call", { name: "get_control", arguments: { id: "merge-review" } });
  assert.match(result.result.content[0].text, /blocked unapproved merge/);
  assert.equal(request("tools/call", { name: "get_control", arguments: { id: "__proto__" } }).result.isError, true);
  assert.equal(request("tools/call", { name: "get_control", arguments: { id: "merge-review", extra: true } }).result.isError, true);
  assert.equal(request("write").error.code, -32601);
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
});

test("MCP stdio returns protocol responses and handles malformed JSON", () => {
  const child = spawnSync(process.execPath, ["tools/control-catalog.mjs"], {
    input: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n{broken\n',
    encoding: "utf8"
  });
  assert.equal(child.status, 0, child.stderr);
  const output = child.stdout.trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(output[0].result.tools.length, 1);
  assert.equal(output[1].error.code, -32700);
});

test("hook records metadata without storing arguments or results", async () => {
  const directory = await mkdtemp(join(tmpdir(), "governance-hook-"));
  try {
    const child = spawnSync(process.execPath, ["scripts/audit-hook.mjs"], {
      input: JSON.stringify({ toolName: "view", toolArgs: { text: "SYNTHETIC-PRIVATE-INPUT" }, toolResult: "SYNTHETIC-PRIVATE-OUTPUT" }),
      env: { ...process.env, DEMO_AUDIT_DIR: directory }, encoding: "utf8"
    });
    assert.equal(child.status, 0, child.stderr);
    assert.deepEqual(JSON.parse(child.stdout), {});
    const text = await readFile(join(directory, "tools.jsonl"), "utf8");
    assert.equal(JSON.parse(text).toolName, "view");
    assert.doesNotMatch(text, /SYNTHETIC-PRIVATE/);
    const invalid = spawnSync(process.execPath, ["scripts/audit-hook.mjs"], { input: "{}", env: { ...process.env, DEMO_AUDIT_DIR: directory } });
    assert.notEqual(invalid.status, 0);
  } finally {
    await rm(directory, { recursive: true });
  }
});
