import { mkdir, writeFile } from "node:fs/promises";

const { GITHUB_SHA, GITHUB_RUN_ID, GITHUB_REPOSITORY, GITHUB_SERVER_URL, GITHUB_REF } = process.env;
if (!GITHUB_SHA || !GITHUB_RUN_ID || !GITHUB_REPOSITORY || !GITHUB_SERVER_URL || GITHUB_REF !== "refs/heads/main") {
  throw new Error("Run this rehearsal from main in GitHub Actions.");
}
await mkdir(".demo-evidence", { recursive: true });
await writeFile(".demo-evidence/release.json", JSON.stringify({
  revision: GITHUB_SHA,
  run: `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`,
  generatedAt: new Date().toISOString(),
  environment: "production-demo",
  result: "Rehearsal completed; no application was deployed.",
  boundary: "Approval enforcement depends on live environment settings. Verify those settings and the run's deployment review."
}, null, 2) + "\n");
console.log("Release evidence written. No application was deployed.");
