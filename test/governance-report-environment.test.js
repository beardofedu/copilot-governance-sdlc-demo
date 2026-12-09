import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateLive } from "../tools/governance-report.mjs";

const ok = (value) => ({ ok: true, value });
const failed = { ok: false, error: "HTTP 403" };
const snapshot = (environment, branchPolicies, approvals = []) => ({
  repository: ok({ owner: { type: "User" } }),
  rulesets: failed,
  environment: ok(environment),
  branchPolicies,
  actions: failed,
  workflowPermissions: failed,
  repoSecrets: failed,
  envSecrets: failed,
  latestRun: { status: "completed", conclusion: "success", html_url: "https://example.test/run" },
  approvals: ok(approvals)
});
const status = (input, control) => evaluateLive(input).find((entry) => entry.control === control).status;
const review = (state, name = "production-demo") => ({ state, environments: [{ name }] });

test("deployment branch restriction follows the environment policy mode", () => {
  const control = "Deployment branches restricted";
  assert.equal(status(snapshot({ deployment_branch_policy: { protected_branches: true, custom_branch_policies: false } }, failed), control), "pass");
  assert.equal(status(snapshot({ deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } }, failed), control), "unknown");
  assert.equal(status(snapshot({ deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } }, ok({ branch_policies: [{ name: "main" }] })), control), "pass");
  assert.equal(status(snapshot({ deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } }, ok({ branch_policies: [] })), control), "gap");
  assert.equal(status(snapshot({ deployment_branch_policy: null }, ok({ branch_policies: [{ name: "main" }] })), control), "gap");
  assert.equal(status(snapshot({}, failed), control), "unknown");
  assert.equal(status({ ...snapshot({}, failed), environment: failed }, control), "unknown");
});

test("release approval only counts applicable unambiguous approved reviews", () => {
  const control = "Latest release rehearsal approval";
  const branchPolicies = ok({ branch_policies: [] });
  const check = (reviews) => status(snapshot({}, branchPolicies, reviews), control);
  assert.equal(check([review("approved")]), "pass");
  assert.equal(check([review("rejected")]), "gap");
  assert.equal(check([review("approved", "staging")]), "gap");
  assert.equal(check([review("approved"), review("rejected")]), "unknown");
  assert.equal(check([review("rejected"), review("approved")]), "unknown");
  assert.equal(check([review("approved"), review("rejected", "staging")]), "pass");
  assert.equal(check([review("pending")]), "unknown");
});
