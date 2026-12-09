import { readFileSync } from "node:fs";

export class ValidationError extends Error {}

const data = JSON.parse(readFileSync(new URL("./delivery-data.json", import.meta.url), "utf8"));
const RECENT_LIMIT = 8;

function dayRange(endDate, count) {
  const days = [];
  const cursor = new Date(`${endDate}T00:00:00Z`);
  cursor.setUTCDate(cursor.getUTCDate() - (count - 1));
  for (let i = 0; i < count; i++) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

function validateReleaseDate(value) {
  const message = "Release date must be a real calendar date in YYYY-MM-DD form.";
  if (typeof value !== "string" || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) {
    throw new ValidationError(message);
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ValidationError(message);
  }
}

export function buildDashboard(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new ValidationError("Provide dashboard options as an object.");
  }
  const { team = "all" } = options;
  if (team !== "all" && !data.teams.some((known) => known.id === team)) {
    throw new ValidationError("Team must be all or a known team id.");
  }
  const releaseDate = Object.hasOwn(options, "releaseDate") ? options.releaseDate : data.asOf;
  validateReleaseDate(releaseDate);
  const freeze = data.freezeWindows.find(({ start, end }) => start <= releaseDate && releaseDate <= end);

  const teamNames = Object.fromEntries(data.teams.map(({ id, name }) => [id, name]));
  const services = data.services.filter((service) => team === "all" || service.team === team);
  const serviceIds = new Set(services.map((service) => service.id));
  const deploys = data.deploys.filter((deploy) => serviceIds.has(deploy.service));
  const unsuccessful = deploys.filter((deploy) => deploy.status !== "success").length;
  const names = Object.fromEntries(data.services.map(({ id, name }) => [id, name]));

  const daily = dayRange(data.asOf, 14).map((date) => {
    const today = deploys.filter((deploy) => deploy.date === date);
    return {
      date,
      success: today.filter((deploy) => deploy.status === "success").length,
      unsuccessful: today.filter((deploy) => deploy.status !== "success").length
    };
  });

  return {
    asOf: data.asOf,
    releaseDate,
    changeFreeze: freeze ? { active: true, name: freeze.name, start: freeze.start, end: freeze.end } : { active: false },
    team,
    teams: data.teams,
    summary: {
      services: services.length,
      deploys: deploys.length,
      unsuccessfulDeploys: unsuccessful,
      changeFailureRate: deploys.length ? Math.round((unsuccessful / deploys.length) * 100) : 0
    },
    daily,
    services: services.map((service) => {
      const history = deploys.filter((deploy) => deploy.service === service.id);
      const last = history.at(-1);
      let releaseStatus = "ready";
      if (freeze && service.tier === "critical") releaseStatus = "frozen";
      else if (!service.rollbackPlan) releaseStatus = "needs-rollback-plan";
      return {
        id: service.id,
        name: service.name,
        team: teamNames[service.team],
        tier: service.tier,
        deploys: history.length,
        lastDeploy: last?.date ?? null,
        lastStatus: last?.status ?? null,
        releaseStatus
      };
    }),
    recentDeploys: deploys.slice(-RECENT_LIMIT).reverse().map((deploy) => ({
      ...deploy,
      serviceName: names[deploy.service]
    })),
    notice: "Synthetic data. A dashboard status never approves or performs a deployment."
  };
}
