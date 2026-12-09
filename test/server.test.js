import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../src/server.js";

test("HTTP service exposes the UI, validates queries, and returns dashboard data", async (t) => {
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
  assert.equal((await fetch(`${url}/api/dashboard`, { method: "POST" })).status, 405);
  for (const query of ["team=unknown", "team=payments&team=platform", "region=eu"]) {
    const response = await fetch(`${url}/api/dashboard?${query}`);
    assert.equal(response.status, 400, query);
    assert.ok((await response.json()).error);
  }
  const all = await fetch(`${url}/api/dashboard`);
  assert.equal(all.status, 200);
  assert.equal((await all.json()).summary.deploys, 50);
  const team = await (await fetch(`${url}/api/dashboard?team=platform`)).json();
  assert.equal(team.summary.services, 2);
  const governancePage = await fetch(`${url}/governance`);
  assert.equal(governancePage.status, 200);
  assert.match(await governancePage.text(), /synthetic org/);
  const governance = await fetch(`${url}/api/governance`);
  assert.equal(governance.status, 200);
  assert.ok((await governance.json()).repository.inventory.total > 0);
  assert.equal((await fetch(`${url}/api/governance?team=payments`)).status, 400);
});
