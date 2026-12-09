export class ValidationError extends Error {}

export function assessChange(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("Provide a change object.");
  }
  const { title, environment, databaseMigration, customerData, rollbackPlanProvided } = input;
  if (typeof title !== "string" || !title.trim() || title.length > 120) {
    throw new ValidationError("Title must contain 1-120 characters.");
  }
  if (!["staging", "production"].includes(environment)) {
    throw new ValidationError("Environment must be staging or production.");
  }
  if (typeof databaseMigration !== "boolean" || typeof customerData !== "boolean") {
    throw new ValidationError("databaseMigration and customerData must be booleans.");
  }
  const isProduction = environment === "production";
  const hasRollbackFlag = Object.hasOwn(input, "rollbackPlanProvided");
  if ((isProduction && !hasRollbackFlag) || (hasRollbackFlag && typeof rollbackPlanProvided !== "boolean")) {
    throw new ValidationError("rollbackPlanProvided is required for production and must be a boolean when provided.");
  }

  const reasons = [];
  if (isProduction) reasons.push("Production target");
  if (databaseMigration) reasons.push("Database migration");
  if (customerData) reasons.push("Customer-data path");
  const highRisk = reasons.length > 0;
  return {
    title: title.trim(),
    environment,
    risk: highRisk ? "high" : "standard",
    requiredApprovals: highRisk ? 2 : 1,
    requiredChecks: ["verify", "CodeQL"],
    deploymentGate: isProduction ? "Human environment approval" : "Maintainer review",
    reasons,
    notice: "Illustrative policy only. This response does not configure or enforce GitHub controls.",
    readyForRelease: !isProduction || rollbackPlanProvided
  };
}
