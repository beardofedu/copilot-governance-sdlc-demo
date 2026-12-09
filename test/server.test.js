import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../src/server.js";

test("HTTP service exposes the UI, validates requests, and evaluates policy", async (t) => {
  const server = createApp();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const url = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await (await fetch(`${url}/health`)).json()).status, "ok");
  const home = await fetch(url);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Training only/);
  assert.ok(home.headers.get("content-security-policy"));
  assert.equal((await fetch(`${url}/missing`)).status, 404);
  assert.equal((await fetch(`${url}/api/assessments`)).status, 405);
  assert.equal((await fetch(`${url}/api/assessments`, { method: "POST", body: "{}" })).status, 415);
  const post = (body) => fetch(`${url}/api/assessments`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  assert.equal((await post("{broken")).status, 400);
  assert.equal((await post("{}")).status, 400);
  assert.equal((await post(JSON.stringify({ title: "x".repeat(9000) }))).status, 413);
  const result = await post(JSON.stringify({ title: "Release", environment: "production", databaseMigration: false, customerData: false }));
  assert.equal(result.status, 200);
  assert.equal((await result.json()).requiredApprovals, 2);
});
