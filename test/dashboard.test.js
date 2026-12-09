import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDashboard, ValidationError } from "../src/dashboard.js";

const baseline = {};

test("dashboard summarizes fourteen days of synthetic deploys", () => {
  const result = buildDashboard(baseline);
  assert.equal(result.asOf, "2026-12-11");
  assert.equal(result.summary.services, 6);
  assert.equal(result.summary.deploys, 50);
  assert.equal(result.summary.unsuccessfulDeploys, 11);
  assert.equal(result.summary.changeFailureRate, 22);
  assert.equal(result.daily.length, 14);
  assert.equal(result.daily.reduce((sum, day) => sum + day.success + day.unsuccessful, 0), 50);
  assert.match(result.notice, /never approves or performs a deployment/);
});

test("recent deploys are newest first and keep markup as plain data", () => {
  const { recentDeploys } = buildDashboard(baseline);
  assert.equal(recentDeploys.length, 8);
  assert.ok(recentDeploys[0].date >= recentDeploys.at(-1).date);
  assert.ok(recentDeploys.some((deploy) => deploy.note.includes("<script>")));
});

test("team filter limits services, deploys, and summary", () => {
  const result = buildDashboard({ ...baseline, team: "payments" });
  assert.equal(result.team, "payments");
  assert.deepEqual(result.services.map((service) => service.id), ["checkout-api", "payments-worker"]);
  assert.ok(result.recentDeploys.every((deploy) => ["checkout-api", "payments-worker"].includes(deploy.service)));
  assert.equal(result.summary.services, 2);
});

for (const options of [null, [], "payments", { team: "Payments" }, { team: "" }, { team: 1 }]) {
  test(`invalid dashboard options fail explicitly: ${JSON.stringify(options)}`, () => {
    assert.throws(() => buildDashboard(options), ValidationError);
  });
}
