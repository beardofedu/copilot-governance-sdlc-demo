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

  const baseline = { title: "Release", environment: "staging", databaseMigration: false, customerData: false };
  const production = { ...baseline, environment: "production" };
  // An explicit boolean keeps the production approval fixture valid under the new contract.
  for (const rollbackPlanProvided of [true, false]) {
    await t.test(`production readiness with rollbackPlanProvided: ${rollbackPlanProvided}`, async () => {
      const result = await post(JSON.stringify({ ...production, rollbackPlanProvided }));
      assert.equal(result.status, 200);
      assert.deepEqual(await result.json(), {
        title: "Release",
        environment: "production",
        risk: "high",
        requiredApprovals: 2,
        requiredChecks: ["verify", "CodeQL"],
        deploymentGate: "Human environment approval",
        reasons: ["Production target"],
        notice: "Illustrative policy only. This response does not configure or enforce GitHub controls.",
        readyForRelease: rollbackPlanProvided
      });
    });
  }

  for (const rollback of [{}, { rollbackPlanProvided: true }, { rollbackPlanProvided: false }]) {
    await t.test(`staging readiness with rollbackPlanProvided: ${rollback.rollbackPlanProvided ?? "missing"}`, async () => {
      const result = await post(JSON.stringify({ ...baseline, ...rollback }));
      assert.equal(result.status, 200);
      assert.equal((await result.json()).readyForRelease, true);
    });
  }

  for (const [input, invalidValues] of [[production, [undefined, "false", null]], [baseline, ["false", null]]]) {
    for (const rollbackPlanProvided of invalidValues) {
      const value = rollbackPlanProvided === undefined ? "missing" : JSON.stringify(rollbackPlanProvided);
      await t.test(`${input.environment} rejects rollbackPlanProvided: ${value}`, async () => {
        const result = await post(JSON.stringify({ ...input, rollbackPlanProvided }));
        assert.equal(result.status, 400);
        assert.match((await result.json()).error, /rollbackPlanProvided/);
      });
    }
  }
});
