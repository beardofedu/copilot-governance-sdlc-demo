#!/usr/bin/env node
// Read-only governance report. Uses `gh api` GET requests only; never changes settings.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { repositoryPolicyProblems } from "./policy-checks.mjs";
import { exceptionFindings, inventoryMetrics, loadExceptions, loadInventory } from "../src/governance.js";

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ENVIRONMENT = "production-demo";

async function gh(path) {
  try {
    const { stdout } = await run("gh", ["api", "-H", "Accept: application/vnd.github+json", path], { maxBuffer: 8 * 1024 * 1024 });
    return { ok: true, value: JSON.parse(stdout) };
  } catch (error) {
    const message = String(error.stderr || error.message).split("\n")[0].slice(0, 200);
    return { ok: false, error: message };
  }
}

export async function collectSnapshot(repo, get = gh) {
  const base = `repos/${repo}`;
  const [repository, rulesetList, environment, branchPolicies, actions, workflowPermissions, repoSecrets, envSecrets, runs] = await Promise.all([
    get(base),
    get(`${base}/rulesets?includes_parents=true`),
    get(`${base}/environments/${ENVIRONMENT}`),
    get(`${base}/environments/${ENVIRONMENT}/deployment-branch-policies`),
    get(`${base}/actions/permissions`),
    get(`${base}/actions/permissions/workflow`),
    get(`${base}/actions/secrets?per_page=1`),
    get(`${base}/environments/${ENVIRONMENT}/secrets?per_page=1`),
    get(`${base}/actions/workflows/release-rehearsal.yml/runs?per_page=1`)
  ]);
  const rulesets = rulesetList.ok
    ? await (async () => {
        const details = await Promise.all(rulesetList.value.map(async (item) => ({
          id: item.id,
          result: await get(`${base}/rulesets/${item.id}`)
        })));
        const failures = details.filter((item) => !item.result.ok);
        return failures.length
          ? { ok: false, error: `Ruleset detail fetch failed: ${failures.map((item) => `${item.id} (${item.result.error})`).join("; ")}` }
          : { ok: true, value: details.map((item) => item.result.value) };
      })()
    : rulesetList;
  const latestRun = runs.ok ? runs.value.workflow_runs?.[0] : undefined;
  const approvals = latestRun ? await get(`${base}/actions/runs/${latestRun.id}/approvals`) : { ok: false, error: "no release rehearsal run found" };
  return { repo, repository, rulesets, environment, branchPolicies, actions, workflowPermissions, repoSecrets, envSecrets, latestRun: latestRun ?? null, approvals };
}

const finding = (goal, control, status, detail) => ({ goal, control, status, detail });

export function evaluateLive(snapshot) {
  const out = [];
  const unknown = (goal, control, result) => out.push(finding(goal, control, "unknown", `Not readable: ${result.error}`));
  const repository = snapshot.repository.ok ? snapshot.repository.value : null;
  const ownerType = repository?.owner?.type;
  const unknownRulesets = (result) => {
    for (const [goal, control] of [
      [6, "Active default-branch ruleset"],
      [6, "Pull request required"],
      [6, "Required status checks"],
      [6, "Force-push and deletion blocked"],
      [7, "CODEOWNERS approval required"],
      [7, "Stale approvals dismissed on push"],
      [7, "No standing ruleset bypass"],
      [8, "Merge queue required"]
    ]) unknown(goal, control, result);
  };

  if (!snapshot.rulesets.ok) {
    unknownRulesets(snapshot.rulesets);
  } else {
    const defaultBranch = repository?.default_branch;
    const glob = (pattern) => {
      if (typeof pattern !== "string" || /[\[\]{}\\]/.test(pattern) || pattern.includes("**") || pattern.startsWith("~")) {
        return null;
      }
      let regex = "^";
      for (const char of pattern) {
        regex += char === "*" ? "[^/]*" : char === "?" ? "[^/]" : /[\\^$+.()|]/.test(char) ? `\\${char}` : char;
      }
      return new RegExp(`${regex}$`);
    };
    const matchesRef = (pattern) => {
      if (pattern === "~ALL") return { matched: true };
      if (pattern === "~DEFAULT_BRANCH") return { matched: defaultBranch ? true : undefined, unsupported: !defaultBranch };
      if (!defaultBranch) return { matched: false };
      if (pattern === `refs/heads/${defaultBranch}`) return { matched: true };
      const matcher = glob(pattern);
      return matcher ? { matched: matcher.test(`refs/heads/${defaultBranch}`) } : { unsupported: true };
    };

    let matchingState = "matched";
    let active = [];
    let matchingError = "";
    if (!defaultBranch) {
      matchingState = "unknown";
      matchingError = "Repository default branch is not readable.";
    } else {
      active = snapshot.rulesets.value.filter((ruleset) => {
        if (ruleset.target !== "branch" || ruleset.enforcement !== "active") return false;
        const refName = ruleset.conditions?.ref_name;
        const includes = refName?.include;
        const excludes = refName?.exclude ?? [];
        if (!Array.isArray(includes) || includes.length === 0) {
          matchingState = "unknown";
          matchingError = `Ruleset ${ruleset.name ?? "unknown"} has missing or unsupported include conditions.`;
          return false;
        }
        const includeResults = includes.map(matchesRef);
        if (includeResults.some((result) => result.unsupported)) {
          matchingState = "unknown";
          matchingError = `Ruleset ${ruleset.name ?? "unknown"} has unsupported include matching.`;
          return false;
        }
        if (!includeResults.some((result) => result.matched)) return false;
        if (!Array.isArray(excludes)) {
          matchingState = "unknown";
          matchingError = `Ruleset ${ruleset.name ?? "unknown"} has unsupported exclude conditions.`;
          return false;
        }
        const excludeResults = excludes.map(matchesRef);
        if (excludeResults.some((result) => result.unsupported)) {
          matchingState = "unknown";
          matchingError = `Ruleset ${ruleset.name ?? "unknown"} has unsupported exclude matching.`;
          return false;
        }
        return !excludeResults.some((result) => result.matched);
      });
    }

    if (matchingState === "unknown") {
      unknownRulesets({ error: matchingError });
    } else {
      const rules = active.flatMap((ruleset) => (ruleset.rules ?? []).map((rule) => ({ ...rule, ruleset: ruleset.name })));
      const ruleEntries = (type) => rules.filter((entry) => entry.type === type);
      const rule = (type) => ruleEntries(type)[0];
      out.push(finding(6, "Active default-branch ruleset", active.length ? "pass" : "gap",
        active.length ? active.map((ruleset) => ruleset.name).join(", ") : "No active ruleset targets the default branch."));

      const prEntries = ruleEntries("pull_request");
      const pr = prEntries.reduce((effective, entry) => {
        const params = entry.parameters ?? {};
        return {
          require_code_owner_review: effective.require_code_owner_review || params.require_code_owner_review === true,
          dismiss_stale_reviews_on_push: effective.dismiss_stale_reviews_on_push || params.dismiss_stale_reviews_on_push === true,
          required_approving_review_count: Math.max(effective.required_approving_review_count, params.required_approving_review_count ?? 0)
        };
      }, { require_code_owner_review: false, dismiss_stale_reviews_on_push: false, required_approving_review_count: 0 });
      out.push(finding(6, "Pull request required", prEntries.length ? "pass" : "gap", prEntries.length ? "Direct pushes to the default branch are blocked." : "No pull_request rule."));
      const checkEntries = ruleEntries("required_status_checks");
      const contexts = [...new Set(checkEntries.flatMap((entry) => (entry.parameters?.required_status_checks ?? []).map((check) => check.context)))];
      const strictRequired = checkEntries.some((entry) => entry.parameters?.strict_required_status_checks_policy === true);
      out.push(finding(6, "Required status checks", contexts.length ? "pass" : "gap",
        contexts.length ? `${contexts.join(", ")}${strictRequired ? " (branch must be up to date)" : ""}` : "No required checks."));
      const hasNonFastForward = ruleEntries("non_fast_forward").length > 0;
      const hasDeletion = ruleEntries("deletion").length > 0;
      out.push(finding(6, "Force-push and deletion blocked", hasNonFastForward && hasDeletion ? "pass" : "gap",
        `non_fast_forward: ${hasNonFastForward}, deletion: ${hasDeletion}`));
      out.push(finding(7, "CODEOWNERS approval required", prEntries.length && pr.require_code_owner_review ? "pass" : "gap",
        `require_code_owner_review: ${pr.require_code_owner_review}; approvals required: ${pr.required_approving_review_count}`));
      out.push(finding(7, "Stale approvals dismissed on push", prEntries.length && pr.dismiss_stale_reviews_on_push ? "pass" : "gap",
        `dismiss_stale_reviews_on_push: ${pr.dismiss_stale_reviews_on_push}`));
      const bypass = active.flatMap((ruleset) => (ruleset.bypass_actors ?? []).map((actor) => `${ruleset.name}: ${actor.actor_type} ${actor.actor_id ?? ""} (${actor.bypass_mode})`.replace(" ()", "")));
      out.push(finding(7, "No standing ruleset bypass", bypass.length ? "gap" : "pass",
        bypass.length ? `Bypass actors: ${bypass.join("; ")}. Anyone listed can merge without the review gate.` : "No bypass actors."));
      if (rule("copilot_code_review")) {
        out.push(finding(7, "Copilot code review rule", "info", "Requests AI review automatically. It comments; it does not count as the required human approval."));
      }
      const queue = rule("merge_queue");
      out.push(finding(8, "Merge queue required", queue ? "pass" : ownerType === "User" ? "info" : "gap",
        queue ? `${queue.parameters.merge_method}, ${queue.parameters.grouping_strategy}` :
          ownerType === "User" ? "Not available for repositories owned by a personal account. Use governance/rulesets/governed-main-merge-queue.json in an organization-owned copy." :
            "No merge_queue rule. Consider governance/rulesets/governed-main-merge-queue.json for busy branches."));
    }
  }

  if (!snapshot.environment.ok) {
    unknown(8, `Environment ${ENVIRONMENT}`, snapshot.environment);
    unknown(8, "Deployment branches restricted", snapshot.environment);
  } else {
    const environment = snapshot.environment.value;
    const reviewers = environment.protection_rules?.find((rule) => rule.type === "required_reviewers");
    const names = reviewers?.reviewers?.map((entry) => entry.reviewer?.login ?? entry.reviewer?.slug).filter(Boolean) ?? [];
    out.push(finding(8, "Release environment requires a reviewer", names.length ? "pass" : "gap",
      names.length ? `Reviewers: ${names.join(", ")}` : "No required reviewers. Jobs targeting this environment run without approval."));
    out.push(finding(8, "Self-review prevented", reviewers?.prevent_self_review ? "pass" : "gap",
      reviewers?.prevent_self_review ? "The person who triggers a run cannot approve it." : "prevent_self_review is off: approvals may not be independent."));
    out.push(finding(8, "Administrators cannot bypass the environment", environment.can_admins_bypass === false ? "pass" : "gap",
      `can_admins_bypass: ${environment.can_admins_bypass}`));
    const policy = environment.deployment_branch_policy;
    if (policy?.protected_branches === true) {
      out.push(finding(8, "Deployment branches restricted", "pass", "Protected branches only."));
    } else if (policy?.custom_branch_policies === true) {
      if (!snapshot.branchPolicies.ok) {
        unknown(8, "Deployment branches restricted", snapshot.branchPolicies);
      } else {
        const policies = snapshot.branchPolicies.value.branch_policies?.map((entry) => entry.name) ?? [];
        out.push(finding(8, "Deployment branches restricted", policies.length ? "pass" : "gap",
          policies.length ? `Allowed: ${policies.join(", ")}` : "No custom deployment branch policy found."));
      }
    } else if (policy === null || (policy?.protected_branches === false && policy?.custom_branch_policies === false)) {
      out.push(finding(8, "Deployment branches restricted", "gap", "Deployment branches are not restricted."));
    } else {
      out.push(finding(8, "Deployment branches restricted", "unknown", "Deployment branch policy is not readable."));
    }
  }

  if (!snapshot.workflowPermissions.ok) {
    unknown(9, "Default GITHUB_TOKEN permissions", snapshot.workflowPermissions);
  } else {
    const value = snapshot.workflowPermissions.value;
    out.push(finding(9, "Default GITHUB_TOKEN is read-only", value.default_workflow_permissions === "read" ? "pass" : "gap",
      `default_workflow_permissions: ${value.default_workflow_permissions}`));
    out.push(finding(9, "Workflows cannot approve pull requests", value.can_approve_pull_request_reviews === false ? "pass" : "gap",
      `can_approve_pull_request_reviews: ${value.can_approve_pull_request_reviews}`));
  }
  if (snapshot.actions.ok) {
    const value = snapshot.actions.value;
    out.push(finding(9, "Allowed actions restricted", value.allowed_actions === "all" ? "gap" : "pass",
      `allowed_actions: ${value.allowed_actions}`));
    out.push(finding(9, "SHA pinning enforced by setting", value.sha_pinning_required ? "pass" : "gap",
      value.sha_pinning_required ? "sha_pinning_required: true" : "Workflows here are pinned (checked by tests), but the repository setting does not enforce it."));
  } else {
    unknown(9, "Actions policy", snapshot.actions);
  }
  if (repository?.security_and_analysis) {
    const status = (name) => repository.security_and_analysis[name]?.status;
    out.push(finding(9, "Secret scanning enabled", status("secret_scanning") === "enabled" ? "pass" : "gap", `secret_scanning: ${status("secret_scanning") ?? "unknown"}`));
    out.push(finding(9, "Push protection enabled", status("secret_scanning_push_protection") === "enabled" ? "pass" : "gap",
      `secret_scanning_push_protection: ${status("secret_scanning_push_protection") ?? "unknown"}`));
  } else {
    out.push(finding(9, "Secret scanning and push protection", "unknown", "security_and_analysis not readable with this token."));
  }
  const count = (result) => (result.ok ? String(result.value.total_count) : "unknown");
  out.push(finding(9, "Secrets inventory", "info",
    `Repository Actions secrets: ${count(snapshot.repoSecrets)}; ${ENVIRONMENT} environment secrets: ${count(snapshot.envSecrets)}. Names and values are not printed.`));

  if (snapshot.latestRun && snapshot.approvals.ok) {
    const approvals = snapshot.approvals.value.filter((entry) => entry.environments?.some((env) => env.name === ENVIRONMENT));
    const waiting = ["waiting", "pending", "queued", "requested"].includes(snapshot.latestRun.status);
    const states = new Set(approvals.map((entry) => entry.state));
    const status = !approvals.length ? (waiting ? "info" : "gap")
      : states.size > 1 || !["approved", "rejected"].includes(approvals[0].state) ? "unknown"
        : approvals[0].state === "approved" ? "pass" : "gap";
    const detail = !approvals.length
      ? waiting ? `Run is ${snapshot.latestRun.status} with no ${ENVIRONMENT} review recorded yet: ${snapshot.latestRun.html_url}`
        : `No ${ENVIRONMENT} review recorded on ${snapshot.latestRun.html_url} (${snapshot.latestRun.conclusion ?? snapshot.latestRun.status})`
      : states.size > 1 ? `Conflicting ${ENVIRONMENT} reviews; final decision cannot be determined from review history: ${snapshot.latestRun.html_url}`
        : `${ENVIRONMENT} review state: ${approvals[0].state} (run ${snapshot.latestRun.html_url})`;
    out.push(finding(10, "Latest release rehearsal approval", status, detail));
  } else {
    out.push(finding(10, "Latest release rehearsal approval", "unknown", snapshot.approvals.error ?? "not readable"));
  }
  out.push(finding(10, "Organization audit log", "info", ownerType === "Organization"
    ? "Organization owners can query agent and Copilot events in the audit log; this report does not read it."
    : "Personal-account repositories have no organization audit log. Use PR timelines, Actions logs, and deployment reviews as evidence."));
  return out;
}

export function evaluateLocal(root = ROOT, now = new Date()) {
  const problems = repositoryPolicyProblems(root);
  const inventory = inventoryMetrics(loadInventory(), now);
  const exceptions = exceptionFindings(loadExceptions(), now);
  return [
    finding(5, "Every customization inventoried with a CODEOWNER", problems.length ? "gap" : "pass", problems.length ? problems.join("; ") : `${inventory.total} items, ${inventory.ownerCoverage}% with an owner`),
    finding(11, "Agent configuration reviews current", inventory.overdueReviews.length ? "gap" : "pass",
      inventory.overdueReviews.length ? `Overdue: ${inventory.overdueReviews.join(", ")}` : `Next review due ${inventory.nextReviewDue}`),
    finding(10, "Policy exceptions valid", exceptions.problems.length ? "gap" : "pass",
      exceptions.problems.length ? exceptions.problems.map((item) => `${item.id}: ${item.problem}`).join("; ") : `${exceptions.active.length} active, ${exceptions.closed} closed`)
  ];
}

function print(repo, findings) {
  const mark = { pass: "PASS", gap: "GAP ", unknown: "??? ", info: "INFO" };
  console.log(`Governance report for ${repo} (read-only)\n`);
  for (const item of [...findings].sort((a, b) => a.goal - b.goal)) {
    console.log(`${mark[item.status]}  [goal ${item.goal}] ${item.control}\n      ${item.detail}`);
  }
  const totals = findings.reduce((sum, item) => ({ ...sum, [item.status]: (sum[item.status] ?? 0) + 1 }), {});
  console.log(`\n${totals.pass ?? 0} pass, ${totals.gap ?? 0} gap, ${totals.unknown ?? 0} unknown, ${totals.info ?? 0} info.`);
  console.log("A GAP is a decision for a human owner, not something this tool changes.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const repoIndex = args.indexOf("--repo");
  let repo = repoIndex >= 0 ? args[repoIndex + 1] : undefined;
  if (!repo) {
    const current = await run("gh", ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]).catch(() => null);
    repo = current?.stdout.trim() || "beardofedu/copilot-governance-sdlc-demo";
  }
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("--repo must be owner/name.");
  const findings = [...evaluateLocal(), ...evaluateLive(await collectSnapshot(repo))];
  if (args.includes("--json")) console.log(JSON.stringify({ repo, findings }, null, 2));
  else print(repo, findings);
  if (args.includes("--strict") && findings.some((item) => item.status === "gap")) process.exitCode = 1;
}
