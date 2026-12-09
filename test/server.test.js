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
  const dashboard = await all.json();
  assert.equal(dashboard.summary.deploys, 50);
  assert.equal(dashboard.releaseDate, dashboard.asOf);
  assert.deepEqual(dashboard.changeFreeze, { active: false });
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

test("HTTP dashboard evaluates release dates without relaxing query validation", async (t) => {
  const server = createApp();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const url = `http://127.0.0.1:${server.address().port}/api/dashboard`;

  for (const [releaseDate, active] of [
    ["2026-12-17", false], ["2026-12-18", true], ["2026-12-20", true],
    ["2027-01-04", true], ["2027-01-05", false]
  ]) {
    const response = await fetch(`${url}?releaseDate=${releaseDate}`);
    assert.equal(response.status, 200, releaseDate);
    const result = await response.json();
    assert.equal(result.releaseDate, releaseDate);
    assert.deepEqual(result.changeFreeze, active
      ? { active: true, name: "Holiday change freeze", start: "2026-12-18", end: "2027-01-04" }
      : { active: false }, releaseDate);
    assert.deepEqual(Object.fromEntries(result.services.map(({ id, releaseStatus }) => [id, releaseStatus])), {
      "checkout-api": active ? "frozen" : "ready",
      "payments-worker": active ? "frozen" : "needs-rollback-plan",
      "catalog-web": "ready",
      "search-api": active ? "frozen" : "ready",
      notifications: "needs-rollback-plan",
      "feature-flags": active ? "frozen" : "ready"
    }, releaseDate);
  }

  const filtered = await fetch(`${url}?team=payments&releaseDate=2026-12-20`);
  assert.equal(filtered.status, 200);
  const result = await filtered.json();
  assert.equal(result.team, "payments");
  assert.equal(result.changeFreeze.active, true);
  assert.deepEqual(result.services.map(({ id, releaseStatus }) => [id, releaseStatus]), [
    ["checkout-api", "frozen"], ["payments-worker", "frozen"]
  ]);

  for (const releaseDate of ["2026-02-30", "12/20/2026", "", "20261220", "null", "2026-12-20\n"]) {
    const response = await fetch(`${url}?${new URLSearchParams({ releaseDate })}`);
    assert.equal(response.status, 400, JSON.stringify(releaseDate));
    assert.match((await response.json()).error, /real calendar date/);
  }
  const duplicate = await fetch(`${url}?releaseDate=2026-12-20&releaseDate=2026-12-20`);
  assert.equal(duplicate.status, 400);
  assert.match((await duplicate.json()).error, /once/);
});
