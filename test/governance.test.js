import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { inventoryProblems, parseCodeowners, repositoryPolicyProblems, workflowProblems } from "../tools/policy-checks.mjs";
import { evaluateLive } from "../tools/governance-report.mjs";
import { buildGovernance, exceptionFindings, inventoryMetrics, loadExceptions, loadInventory } from "../src/governance.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const codeowners = parseCodeowners("* @owner\n/.github/ @platform\n");
const item = {
  id: "planner", kind: "agent-profile", path: ".github/agents/planner.agent.md", owner: "@platform",
  purpose: "Plans", tools: ["read"], dataAccess: "Repo", network: "None", credentials: "None",
  risk: "low", reviewIntervalDays: 90, lastReviewed: "2026-12-01", status: "active"
};
const inventory = (items, extra = {}) => ({ policy: { maxReviewIntervalDays: { low: 180, high: 90 } }, items, ...extra });
const exists = () => true;

test("this repository passes its own governance policy checks", () => {
  assert.deepEqual(repositoryPolicyProblems(root), []);
});

test("an agent profile added without an inventory entry is reported", () => {
  const problems = inventoryProblems({
    inventory: inventory([item]),
    files: [item.path, ".github/agents/docs-writer.agent.md"],
    codeowners,
    exists
  });
  assert.deepEqual(problems, [".github/agents/docs-writer.agent.md: customization or tool is not in governance/agent-inventory.json"]);
});

test("inventory entries need a CODEOWNER owner and a review interval within policy", () => {
  const problems = inventoryProblems({
    inventory: inventory([{ ...item, owner: "@someone-else", risk: "high", reviewIntervalDays: 365 }]),
    files: [item.path],
    codeowners,
    exists
  });
  assert.ok(problems.some((problem) => problem.includes("reviewIntervalDays must be 1-90")));
  assert.ok(problems.some((problem) => problem.includes("is not a CODEOWNER")));
});

test("workflow checks catch missing permissions, unpinned actions, and missing merge_group", () => {
  const workflow = "on:\n  pull_request:\njobs:\n  verify:\n    name: verify\n    steps:\n      - uses: actions/checkout@v4\n";
  assert.deepEqual(workflowProblems("ci.yml", workflow, ["verify"]), [
    "ci.yml: no top-level permissions block",
    "ci.yml: actions/checkout@v4 is not pinned to a full commit SHA",
    "ci.yml: reports a required check but does not run on merge_group"
  ]);
  const fixed = `on:\n  pull_request:\n  merge_group:\npermissions:\n  contents: read\njobs:\n  verify:\n    name: verify\n    steps:\n      - uses: actions/checkout@${"a".repeat(40)}\n`;
  assert.deepEqual(workflowProblems("ci.yml", fixed, ["verify"]), []);
});

test("active exceptions must be owned, independently approved, bounded, and unexpired", () => {
  const register = {
    policy: { maxDurationDays: 90, statuses: ["active", "closed"] },
    exceptions: [
      { id: "EX-1", status: "active", owner: "@sec", requester: "@dev", approver: "@dev", compensatingControls: [], approved: "2026-10-01", expires: "2026-12-01" },
      { id: "EX-2", status: "active", owner: "@sec", requester: "@dev", approver: "@sec", compensatingControls: ["Extra review"], approved: "2026-12-01", expires: "2027-06-01" },
      { id: "EX-3", status: "active", owner: "@sec", requester: "@dev", approver: "@sec", compensatingControls: ["Extra review"], approved: "2026-12-01", expires: "2026-12-20" }
    ]
  };
  const result = exceptionFindings(register, new Date("2026-12-10T12:00:00Z"));
  assert.deepEqual(result.problems, [
    { id: "EX-1", problem: "requester approved their own exception" },
    { id: "EX-1", problem: "no compensating controls" },
    { id: "EX-1", problem: "expired but still active" },
    { id: "EX-2", problem: "longer than 90 days" }
  ]);
  assert.deepEqual(result.expiringSoon, ["EX-3"]);
  assert.deepEqual(exceptionFindings(loadExceptions()).problems, []);
});

test("inventory metrics report overdue reviews against a given date", () => {
  const metrics = inventoryMetrics(loadInventory(), new Date("2027-04-01T00:00:00Z"));
  assert.equal(metrics.ownerCoverage, 100);
  assert.ok(metrics.overdueReviews.includes("governed-implementer"));
  assert.deepEqual(inventoryMetrics(loadInventory(), new Date("2026-12-10T00:00:00Z")).overdueReviews, []);
});

test("governance summary separates synthetic org data from repository files", () => {
  const result = buildGovernance({ now: new Date("2026-12-10T00:00:00Z") });
  assert.equal(result.synthetic.usage.find((team) => team.team === "storefront").overBudget, true);
  assert.equal(result.synthetic.scale.latestAgentShare, 56);
  assert.equal(result.synthetic.scale.latestIndependentApprovalRate, 83);
  assert.equal(result.repository.inventory.total, loadInventory().items.length);
  assert.match(result.notice, /synthetic/i);
  assert.throws(() => buildGovernance({ now: new Date("invalid") }));
});

test("live report flags bypass actors, self-review, and unreadable settings without guessing", () => {
  const ok = (value) => ({ ok: true, value });
  const findings = evaluateLive({
    repository: ok({ owner: { type: "User" }, default_branch: "main" }),
    rulesets: ok([{
      name: "Governed main", target: "branch", enforcement: "active",
      conditions: { ref_name: { include: ["~DEFAULT_BRANCH"] } },
      bypass_actors: [{ actor_type: "User", actor_id: 1, bypass_mode: "always" }],
      rules: [{ type: "pull_request", parameters: { require_code_owner_review: true, required_approving_review_count: 1 } }]
    }]),
    environment: ok({ can_admins_bypass: false, protection_rules: [{ type: "required_reviewers", prevent_self_review: false, reviewers: [{ reviewer: { login: "owner" } }] }] }),
    branchPolicies: ok({ branch_policies: [{ name: "main" }] }),
    actions: { ok: false, error: "HTTP 403" },
    workflowPermissions: ok({ default_workflow_permissions: "read", can_approve_pull_request_reviews: false }),
    repoSecrets: ok({ total_count: 0 }),
    envSecrets: ok({ total_count: 0 }),
    latestRun: null,
    approvals: { ok: false, error: "no release rehearsal run found" }
  });
  const status = (control) => findings.find((entry) => entry.control === control)?.status;
  assert.equal(status("No standing ruleset bypass"), "gap");
  assert.equal(status("Self-review prevented"), "gap");
  assert.equal(status("Merge queue required"), "info");
  assert.equal(status("Required status checks"), "gap");
  assert.equal(status("Actions policy"), "unknown");
});
