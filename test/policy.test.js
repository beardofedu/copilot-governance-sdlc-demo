import { test } from "node:test";
import assert from "node:assert/strict";
import { assessChange, ValidationError } from "../src/policy.js";

const baseline = { title: "Update release report", environment: "staging", databaseMigration: false, customerData: false };

test("standard staging changes retain a review and required checks", () => {
  const result = assessChange(baseline);
  assert.equal(result.risk, "standard");
  assert.equal(result.requiredApprovals, 1);
  assert.deepEqual(result.requiredChecks, ["verify", "CodeQL"]);
});

for (const [field, value, reason] of [
  ["environment", "production", "Production target"],
  ["databaseMigration", true, "Database migration"],
  ["customerData", true, "Customer-data path"]
]) {
  test(`${reason} independently requires high-risk review`, () => {
    const result = assessChange({ ...baseline, [field]: value });
    assert.equal(result.risk, "high");
    assert.equal(result.requiredApprovals, 2);
    assert.ok(result.reasons.includes(reason));
  });
}

test("production selects an environment approval without losing risk reasons", () => {
  const result = assessChange({ ...baseline, environment: "production", databaseMigration: true, customerData: true });
  assert.equal(result.deploymentGate, "Human environment approval");
  assert.equal(result.reasons.length, 3);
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
