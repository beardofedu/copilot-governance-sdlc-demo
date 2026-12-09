import { test } from "node:test";
import assert from "node:assert/strict";
import { inventoryProblems, parseCodeowners } from "../tools/policy-checks.mjs";

const item = {
  id: "planner",
  kind: "agent-profile",
  path: ".github/agents/planner.agent.md",
  owner: "@platform",
  purpose: "Plans",
  tools: ["read"],
  dataAccess: "Repo",
  network: "None",
  credentials: "None",
  risk: "low",
  reviewIntervalDays: 90,
  lastReviewed: "2026-12-01",
  status: "active"
};
const codeowners = parseCodeowners("* @owner\n/.github/ @platform\n");
const inventoryProblemsFor = (entry, files = [item.path], nonAgentTools = {}) => inventoryProblems({
  inventory: {
    policy: { maxReviewIntervalDays: { low: 180 } },
    items: [entry],
    nonAgentTools
  },
  files,
  codeowners,
  exists: () => true
});

test("only own non-agent tool exemptions suppress unlisted customization findings", () => {
  const unlistedPath = "tools/unlisted.mjs";
  const inheritedExemption = Object.create({ [unlistedPath]: "inherited entry" });

  assert.deepEqual(inventoryProblemsFor(item, [item.path, unlistedPath], inheritedExemption), [
    `${unlistedPath}: customization or tool is not in governance/agent-inventory.json`
  ]);
  assert.deepEqual(inventoryProblemsFor(item, [item.path, unlistedPath], {
    [unlistedPath]: "explicit non-agent tool"
  }), []);
  for (const path of [
    ".github/agents/docs-writer.agent.md",
    ".github/instructions/example.instructions.md",
    ".github/skills/example/SKILL.md",
    ".github/hooks/example.json",
    ".github/mcp.json"
  ]) {
    assert.deepEqual(inventoryProblemsFor(item, [item.path, path], { [path]: "not a tool" }), [
      `${path}: customization or tool is not in governance/agent-inventory.json`
    ]);
  }
});

test("lastReviewed must use an exact date format and name an actual calendar date", () => {
  for (const lastReviewed of ["2026-02-30", "2026-2-03", "12/01/2026"]) {
    const problems = inventoryProblemsFor({ ...item, lastReviewed });
    assert.ok(problems.includes("planner: lastReviewed must be YYYY-MM-DD"), lastReviewed);
  }

  for (const lastReviewed of ["2024-02-29", "2026-12-01"]) {
    const problems = inventoryProblemsFor({ ...item, lastReviewed });
    assert.ok(!problems.includes("planner: lastReviewed must be YYYY-MM-DD"), lastReviewed);
  }
});
