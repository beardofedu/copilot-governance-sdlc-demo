import { test } from "node:test";
import assert from "node:assert/strict";
import { collectSnapshot, evaluateLive } from "../tools/governance-report.mjs";

const ok = (value) => ({ ok: true, value });

function snapshot(rulesets, defaultBranch = "trunk") {
  return {
    repository: ok({ owner: { type: "Organization" }, default_branch: defaultBranch }),
    rulesets,
    environment: ok({ can_admins_bypass: false, protection_rules: [] }),
    branchPolicies: ok({ branch_policies: [] }),
    actions: ok({ allowed_actions: "all", sha_pinning_required: true }),
    workflowPermissions: ok({ default_workflow_permissions: "read", can_approve_pull_request_reviews: false }),
    repoSecrets: ok({ total_count: 0 }),
    envSecrets: ok({ total_count: 0 }),
    latestRun: null,
    approvals: { ok: false, error: "no release rehearsal run found" }
  };
}

const status = (findings, control) => findings.find((item) => item.control === control)?.status;

test("failed ruleset detail fetches make ruleset findings unknown", async () => {
  const get = async (path) => {
    if (path.endsWith("/rulesets?includes_parents=true")) return ok([{ id: 41 }, { id: 42 }]);
    if (path.endsWith("/rulesets/41")) return ok({ name: "Readable", bypass_actors: [] });
    if (path.endsWith("/rulesets/42")) return { ok: false, error: "HTTP 403" };
    if (path.includes("/runs?")) return ok({ workflow_runs: [] });
    return ok({});
  };
  const collected = await collectSnapshot("example/repo", get);
  assert.equal(collected.rulesets.ok, false);
  assert.match(collected.rulesets.error, /42 \(HTTP 403\)/);
  const findings = evaluateLive(snapshot(collected.rulesets));
  assert.equal(status(findings, "Active default-branch ruleset"), "unknown");
  assert.equal(status(findings, "Pull request required"), "unknown");
  assert.equal(status(findings, "No standing ruleset bypass"), "unknown");
});

test("default-branch matching handles the default branch, all, wildcards, and exclusions", () => {
  const ruleset = (include, exclude = []) => ({
    name: "Governed trunk",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include, exclude } },
    rules: [{ type: "pull_request", parameters: {} }]
  });

  let findings = evaluateLive(snapshot(ok([ruleset(["~DEFAULT_BRANCH"])])));
  assert.equal(status(findings, "Active default-branch ruleset"), "pass");

  findings = evaluateLive(snapshot(ok([ruleset(["refs/heads/main"])])));
  assert.equal(status(findings, "Active default-branch ruleset"), "gap");

  findings = evaluateLive(snapshot(ok([ruleset(["refs/heads/*"])])));
  assert.equal(status(findings, "Active default-branch ruleset"), "pass");

  findings = evaluateLive(snapshot(ok([ruleset(["~ALL"], ["refs/heads/trunk"])])));
  assert.equal(status(findings, "Active default-branch ruleset"), "gap");

  findings = evaluateLive(snapshot(ok([ruleset(["refs/heads/*"])]), "release/trunk"));
  assert.equal(status(findings, "Active default-branch ruleset"), "gap");

  findings = evaluateLive(snapshot(ok([ruleset(["refs/heads/**"])]), "release/trunk"));
  assert.equal(status(findings, "Active default-branch ruleset"), "unknown");
});

test("unsupported ruleset ref patterns are unknown rather than guessed", () => {
  const findings = evaluateLive(snapshot(ok([{
    name: "Unsupported",
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include: ["refs/heads/release-[0-9]"] } },
    rules: []
  }])));
  assert.equal(status(findings, "Active default-branch ruleset"), "unknown");
  assert.equal(status(findings, "Pull request required"), "unknown");
});

test("overlapping rulesets aggregate effective review and check requirements", () => {
  const findings = evaluateLive(snapshot(ok([
    {
      name: "Local",
      target: "branch",
      enforcement: "active",
      conditions: { ref_name: { include: ["~DEFAULT_BRANCH"] } },
      bypass_actors: [],
      rules: [
        { type: "pull_request", parameters: { require_code_owner_review: false, required_approving_review_count: 1, dismiss_stale_reviews_on_push: false } },
        { type: "required_status_checks", parameters: { required_status_checks: [{ context: "unit" }], strict_required_status_checks_policy: false } }
      ]
    },
    {
      name: "Inherited",
      target: "branch",
      enforcement: "active",
      conditions: { ref_name: { include: ["refs/heads/trunk"] } },
      bypass_actors: [],
      rules: [
        { type: "pull_request", parameters: { require_code_owner_review: true, required_approving_review_count: 2, dismiss_stale_reviews_on_push: true } },
        { type: "required_status_checks", parameters: { required_status_checks: [{ context: "unit" }, { context: "security" }], strict_required_status_checks_policy: true } },
        { type: "non_fast_forward", parameters: {} },
        { type: "deletion", parameters: {} }
      ]
    }
  ])));

  const codeowners = findings.find((item) => item.control === "CODEOWNERS approval required");
  assert.equal(codeowners.status, "pass");
  assert.match(codeowners.detail, /approvals required: 2/);
  assert.equal(status(findings, "Stale approvals dismissed on push"), "pass");
  assert.equal(status(findings, "Required status checks"), "pass");
  assert.match(findings.find((item) => item.control === "Required status checks").detail, /unit, security/);
  assert.match(findings.find((item) => item.control === "Required status checks").detail, /\(branch must be up to date\)/);
  assert.equal(status(findings, "Force-push and deletion blocked"), "pass");
});
