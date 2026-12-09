import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDashboard, ValidationError } from "../src/dashboard.js";

const baseline = {};

test("dashboard summarizes fourteen days of synthetic deploys", () => {
  const result = buildDashboard(baseline);
  assert.equal(result.asOf, "2026-12-11");
  assert.equal(result.releaseDate, result.asOf);
  assert.deepEqual(result.changeFreeze, { active: false });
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

for (const releaseDate of ["2026-12-18", "2026-12-20", "2027-01-04"]) {
  test(`a planned release on ${releaseDate} is inside the holiday freeze`, () => {
    const result = buildDashboard({ releaseDate });
    assert.equal(result.releaseDate, releaseDate);
    assert.deepEqual(result.changeFreeze, {
      active: true, name: "Holiday change freeze", start: "2026-12-18", end: "2027-01-04"
    });
    assert.deepEqual(Object.fromEntries(result.services.map(({ id, releaseStatus }) => [id, releaseStatus])), {
      "checkout-api": "frozen",
      "payments-worker": "frozen",
      "catalog-web": "ready",
      "search-api": "frozen",
      notifications: "needs-rollback-plan",
      "feature-flags": "frozen"
    });
  });
}

for (const releaseDate of ["2026-12-17", "2027-01-05"]) {
  test(`a planned release on ${releaseDate} is outside the holiday freeze`, () => {
    const result = buildDashboard({ releaseDate });
    assert.deepEqual(result.changeFreeze, { active: false });
    assert.deepEqual(result.services.filter(({ releaseStatus }) => releaseStatus === "needs-rollback-plan")
      .map(({ id }) => id), ["payments-worker", "notifications"]);
    assert.equal(result.services.filter(({ releaseStatus }) => releaseStatus === "ready").length, 4);
  });
}

test("the planned date changes readiness without shifting team deployment history", () => {
  const original = buildDashboard({ team: "payments" });
  const planned = buildDashboard({ team: "payments", releaseDate: "2026-12-20" });
  assert.deepEqual(planned.services.map(({ id, releaseStatus }) => [id, releaseStatus]), [
    ["checkout-api", "frozen"], ["payments-worker", "frozen"]
  ]);
  assert.equal(planned.asOf, original.asOf);
  assert.deepEqual(planned.summary, original.summary);
  assert.deepEqual(planned.daily, original.daily);
  assert.deepEqual(planned.recentDeploys, original.recentDeploys);
});

for (const releaseDate of ["2026-02-30", "12/20/2026", "", 20261220, null, undefined, "2026-12-20\n"]) {
  test(`invalid release date fails explicitly: ${JSON.stringify(releaseDate)}`, () => {
    assert.throws(() => buildDashboard({ releaseDate }), ValidationError);
  });
}

test("a real leap day is accepted", () => {
  assert.equal(buildDashboard({ releaseDate: "2028-02-29" }).releaseDate, "2028-02-29");
});
