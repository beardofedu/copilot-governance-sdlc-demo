import { test } from "node:test";
import assert from "node:assert/strict";
import { assessChange, ValidationError } from "../src/policy.js";

const baseline = { title: "Update release report", environment: "staging", databaseMigration: false, customerData: false };

test("standard staging changes retain a review and required checks", () => {
  const result = assessChange(baseline);
  assert.equal(result.risk, "standard");
  assert.equal(result.requiredApprovals, 1);
  assert.deepEqual(result.requiredChecks, ["verify", "CodeQL"]);
  assert.equal(result.readyForRelease, true);
});

for (const [reason, overrides] of [
  // Provide the required rollback flag so this fixture isolates production risk.
  ["Production target", { environment: "production", rollbackPlanProvided: true }],
  ["Database migration", { databaseMigration: true }],
  ["Customer-data path", { customerData: true }]
]) {
  test(`${reason} independently requires high-risk review`, () => {
    const result = assessChange({ ...baseline, ...overrides });
    assert.equal(result.risk, "high");
    assert.equal(result.requiredApprovals, 2);
    assert.ok(result.reasons.includes(reason));
  });
}

test("release-ready production still requires environment approval and retains risk reasons", () => {
  const result = assessChange({
    ...baseline,
    environment: "production",
    databaseMigration: true,
    customerData: true,
    rollbackPlanProvided: true
  });
  assert.equal(result.deploymentGate, "Human environment approval");
  assert.equal(result.reasons.length, 3);
  assert.equal(result.readyForRelease, true);
});

for (const input of [
  null, [], {}, { ...baseline, title: " " }, { ...baseline, title: "x".repeat(121) },
  { ...baseline, environment: "prod" }, { ...baseline, customerData: "false" },
  { ...baseline, databaseMigration: null }
]) {
  test(`invalid input fails explicitly: ${JSON.stringify(input)}`, () => {
    assert.throws(() => assessChange(input), ValidationError);
  });
}

test("production with no rollback plan is not release-ready", () => {
  const result = assessChange({
    ...baseline,
    environment: "production",
    rollbackPlanProvided: false
  });
  assert.equal(result.readyForRelease, false);
});

test("production rejects a missing rollback flag", () => {
  assert.throws(() => assessChange({ ...baseline, environment: "production" }), ValidationError);
});

for (const rollbackPlanProvided of [true, false]) {
  test(`staging stays release-ready with rollbackPlanProvided: ${rollbackPlanProvided}`, () => {
    const result = assessChange({ ...baseline, rollbackPlanProvided });
    assert.equal(result.readyForRelease, true);
  });
}

for (const environment of ["production", "staging"]) {
  for (const rollbackPlanProvided of ["false", null, undefined]) {
    test(`${environment} rejects rollbackPlanProvided: ${JSON.stringify(rollbackPlanProvided)}`, () => {
      assert.throws(() => assessChange({ ...baseline, environment, rollbackPlanProvided }), ValidationError);
    });
  }
}
