import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SHA = /^[0-9a-f]{40}$/;
export const SENSITIVE_PATHS = ["/.github/", "/governance/", "/scripts/", "/tools/", "/test/governance.test.js"];
const read = (root, path) => readFileSync(join(root, path), "utf8");
const validISODate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
};

function list(root, directory, test) {
  const absolute = join(root, directory);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { recursive: true })
    .map((entry) => `${directory}/${entry.split("\\").join("/")}`)
    .filter(test)
    .sort();
}

export function discoverCustomizations(root) {
  const single = [".github/copilot-instructions.md", ".github/mcp.json", ".mcp.json", ".vscode/mcp.json"]
    .filter((path) => existsSync(join(root, path)));
  return [
    ...single,
    ...list(root, ".github/instructions", (path) => path.endsWith(".instructions.md")),
    ...list(root, ".github/agents", (path) => path.endsWith(".md")),
    ...list(root, ".github/skills", (path) => path.endsWith("/SKILL.md")),
    ...list(root, ".github/hooks", (path) => path.endsWith(".json")),
    ...list(root, "tools", (path) => /\.(m?js)$/.test(path))
  ];
}

export function parseCodeowners(text) {
  return text.split("\n")
    .map((line) => line.replace(/#.*/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const [pattern, ...owners] = line.split(/\s+/);
      return { pattern, owners };
    });
}

function matches(pattern, path) {
  if (pattern === "*") return true;
  const anchored = pattern.startsWith("/");
  const body = anchored ? pattern.slice(1) : pattern;
  if (body.endsWith("/")) return anchored ? path.startsWith(body) : `/${path}`.includes(`/${body}`);
  return anchored ? path === body : path === body || path.endsWith(`/${body}`);
}

export function ownersFor(rules, path) {
  let owners = [];
  for (const rule of rules) if (matches(rule.pattern, path)) owners = rule.owners;
  return owners;
}

export function inventoryProblems({ inventory, files, codeowners, exists }) {
  const problems = [];
  const required = ["id", "kind", "path", "owner", "purpose", "dataAccess", "network", "credentials", "risk", "lastReviewed", "status"];
  const limits = inventory.policy.maxReviewIntervalDays;
  const listed = new Set();
  const ids = new Set();
  for (const item of inventory.items) {
    const label = item.id ?? item.path ?? "(unnamed)";
    for (const field of required) {
      if (typeof item[field] !== "string" || !item[field].trim()) problems.push(`${label}: missing ${field}`);
    }
    if (!Array.isArray(item.tools)) problems.push(`${label}: tools must be a list`);
    if (ids.has(item.id)) problems.push(`${label}: duplicate id`);
    ids.add(item.id);
    listed.add(item.path);
    if (item.path && !exists(item.path)) problems.push(`${label}: ${item.path} does not exist`);
    if (!(item.risk in limits)) problems.push(`${label}: unknown risk "${item.risk}"`);
    else if (!(Number.isInteger(item.reviewIntervalDays) && item.reviewIntervalDays > 0 && item.reviewIntervalDays <= limits[item.risk])) {
      problems.push(`${label}: reviewIntervalDays must be 1-${limits[item.risk]} for ${item.risk} risk`);
    }
    if (!validISODate(item.lastReviewed)) problems.push(`${label}: lastReviewed must be YYYY-MM-DD`);
    if (item.path && !ownersFor(codeowners, item.path).includes(item.owner)) {
      problems.push(`${label}: owner ${item.owner} is not a CODEOWNER of ${item.path}`);
    }
  }
  const exempt = inventory.nonAgentTools ?? {};
  for (const path of files) {
    const nonAgentTool = path.startsWith("tools/") && /\.(m?js)$/.test(path) && Object.hasOwn(exempt, path);
    if (!listed.has(path) && !nonAgentTool) problems.push(`${path}: customization or tool is not in governance/agent-inventory.json`);
  }
  return problems;
}

export function requiredContexts(ruleset) {
  const rule = ruleset.rules.find((entry) => entry.type === "required_status_checks");
  return rule ? rule.parameters.required_status_checks.map((check) => check.context) : [];
}

export function workflowProblems(name, text, contexts) {
  const problems = [];
  if (!/^permissions:/m.test(text)) problems.push(`${name}: no top-level permissions block`);
  for (const [, reference] of text.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)) {
    if (reference.startsWith("./") || reference.startsWith("docker://")) continue;
    const ref = reference.split("@")[1] ?? "";
    if (!SHA.test(ref)) problems.push(`${name}: ${reference} is not pinned to a full commit SHA`);
  }
  const jobs = text.split(/^jobs:/m)[1] ?? "";
  const jobNames = [...jobs.matchAll(/^ {4}name:\s*["']?([^"'\n]+?)["']?\s*$/gm)].map(([, value]) => value);
  const reportsRequiredCheck = jobNames.some((job) => contexts.includes(job));
  const triggers = text.split(/^on:/m)[1]?.split(/^\S/m)[0] ?? "";
  if (reportsRequiredCheck && !/^\s+merge_group:/m.test(triggers)) {
    problems.push(`${name}: reports a required check but does not run on merge_group`);
  }
  return problems;
}

export function repositoryPolicyProblems(root) {
  const inventory = JSON.parse(read(root, "governance/agent-inventory.json"));
  const ruleset = JSON.parse(read(root, "governance/rulesets/governed-main.json"));
  const codeowners = parseCodeowners(read(root, ".github/CODEOWNERS"));
  const contexts = requiredContexts(ruleset);
  const problems = inventoryProblems({
    inventory,
    files: discoverCustomizations(root),
    codeowners,
    exists: (path) => existsSync(join(root, path))
  });
  for (const file of list(root, ".github/workflows", (path) => /\.ya?ml$/.test(path))) {
    problems.push(...workflowProblems(file, read(root, file), contexts));
  }
  for (const path of SENSITIVE_PATHS) {
    if (!codeowners.some((rule) => rule.pattern === path && rule.owners.length)) {
      problems.push(`CODEOWNERS: no explicit owner for ${path}`);
    }
  }
  return problems;
}
