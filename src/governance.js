import { readFileSync } from "node:fs";
import { ValidationError } from "./dashboard.js";

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const synthetic = load("./governance-data.json");
const DAY = 86_400_000;
const EXPIRING_SOON_DAYS = 14;

const toDay = (value) => Date.parse(`${value}T00:00:00Z`);
const isoDay = (date) => date.toISOString().slice(0, 10);
const validDay = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = toDay(value);
  return Number.isFinite(day) && isoDay(new Date(day)) === value;
};
const identity = (value) => {
  if (typeof value !== "string" || !value.trim()) return null;
  return value.trim().replace(/^@/, "").toLowerCase();
};
const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

function requireDate(now) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new ValidationError("now must be a valid Date.");
  }
  return toDay(isoDay(now));
}

export function loadInventory() {
  return load("../governance/agent-inventory.json");
}

export function loadExceptions() {
  return load("../governance/exceptions.json");
}

export function inventoryMetrics(inventory, now = new Date()) {
  const today = requireDate(now);
  const byKind = {};
  const overdueReviews = [];
  let withOwner = 0;
  let highRisk = 0;
  let nextReviewDue = null;
  for (const item of inventory.items) {
    byKind[item.kind] = (byKind[item.kind] ?? 0) + 1;
    if (typeof item.owner === "string" && item.owner.startsWith("@")) withOwner++;
    if (item.risk === "high") highRisk++;
    const due = toDay(item.lastReviewed) + item.reviewIntervalDays * DAY;
    if (due < today) overdueReviews.push(item.id);
    if (nextReviewDue === null || due < nextReviewDue) nextReviewDue = due;
  }
  const total = inventory.items.length;
  return {
    total,
    byKind,
    ownerCoverage: percent(withOwner, total),
    highRisk,
    overdueReviews,
    nextReviewDue: nextReviewDue === null ? null : isoDay(new Date(nextReviewDue))
  };
}

export function exceptionFindings(register, now = new Date()) {
  const today = requireDate(now);
  const { maxDurationDays, statuses } = register.policy;
  const problems = [];
  const active = [];
  const expiringSoon = [];
  for (const entry of register.exceptions) {
    const fail = (problem) => problems.push({ id: entry.id, problem });
    if (!statuses.includes(entry.status)) fail(`unknown status "${entry.status}"`);
    if (entry.status !== "active") continue;
    active.push(entry.id);
    if (!identity(entry.owner)) fail("no owner");
    const requester = identity(entry.requester);
    const approver = identity(entry.approver);
    if (!requester) fail("no requester");
    if (!approver) fail("no approver");
    else if (requester && approver === requester) fail("requester approved their own exception");
    if (!Array.isArray(entry.compensatingControls) || entry.compensatingControls.length === 0) {
      fail("no compensating controls");
    }
    const approved = validDay(entry.approved) ? toDay(entry.approved) : Number.NaN;
    const expires = validDay(entry.expires) ? toDay(entry.expires) : Number.NaN;
    if (!Number.isFinite(approved) || !Number.isFinite(expires)) {
      fail("approved and expires must be YYYY-MM-DD dates");
      continue;
    }
    if (expires <= approved) fail("expires on or before approval");
    if ((expires - approved) / DAY > maxDurationDays) fail(`longer than ${maxDurationDays} days`);
    if (expires < today) fail("expired but still active");
    else if ((expires - today) / DAY <= EXPIRING_SOON_DAYS) expiringSoon.push(entry.id);
  }
  return {
    total: register.exceptions.length,
    active,
    expiringSoon,
    closed: register.exceptions.filter((entry) => entry.status === "closed").length,
    problems
  };
}

export function buildGovernance({ now = new Date() } = {}) {
  const usage = synthetic.usage.map((team) => ({
    ...team,
    percentOfBudget: percent(team.usageUnits, team.budgetUnits),
    overBudget: team.usageUnits > team.budgetUnits
  }));
  const weeks = synthetic.weeks.map((week) => ({
    ...week,
    agentShare: percent(week.agentPullRequests, week.agentPullRequests + week.humanPullRequests),
    independentApprovalRate: percent(week.agentMergedWithIndependentApproval, week.agentMerged)
  }));
  const first = weeks[0];
  const last = weeks.at(-1);
  return {
    asOf: synthetic.asOf,
    synthetic: {
      dataset: synthetic.dataset,
      usagePeriod: synthetic.usagePeriod,
      usageUnit: synthetic.usageUnit,
      usage,
      weeks,
      scale: {
        agentPullRequestGrowth: `${first.agentPullRequests} to ${last.agentPullRequests} per week`,
        latestAgentShare: last.agentShare,
        latestIndependentApprovalRate: last.independentApprovalRate,
        reviewHoursChange: `${first.medianReviewHours} to ${last.medianReviewHours} hours`
      },
      events: synthetic.events
    },
    repository: {
      source: "governance/agent-inventory.json and governance/exceptions.json in this repository",
      inventory: inventoryMetrics(loadInventory(), now),
      exceptions: exceptionFindings(loadExceptions(), now)
    },
    notice: "Organization metrics are synthetic. Repository counts come from committed files, not live GitHub settings."
  };
}
