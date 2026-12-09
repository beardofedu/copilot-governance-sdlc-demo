# Complete setup and configuration guide

Use this file to understand how the demo fits together and reproduce it.
Start with the [rendered presenter runbook](https://beardofedu.github.io/copilot-governance-sdlc-demo/)
for the live talk. Use [administrator preflight](docs/admin-setup.md) for detailed
GitHub UI steps, plan/visibility requirements, and approval pitfalls.

**No real production system is connected.** All dashboard data is synthetic.
The application, GitHub repository controls, and Copilot runtime are separate layers.

## 1. Local application

Requirements: Node.js 24+ with npm, git, and a browser. GitHub CLI is optional
for inspecting hosted settings. The application has no npm dependencies.

```bash
git clone https://github.com/beardofedu/copilot-governance-sdlc-demo.git
cd copilot-governance-sdlc-demo
npm ci --ignore-scripts
npm run verify
npm start
```

Open http://127.0.0.1:3000. Use a second terminal for commands; stop the server with Ctrl+C.
On macOS/Linux, `PORT=3001 npm start` changes the port. No `.env` file is needed.
Only loopback is bound, so do not treat this as a publicly deployable service.

| File | How it is configured / what it does |
|---|---|
| `package.json`, `package-lock.json` | ES modules; Node 24+; deterministic empty dependency tree. `verify` runs syntax/JSON checks and the test runner. |
| `src/server.js` | Built-in Node HTTP server; serves `/`, `/governance`, `GET /health`, `GET /api/dashboard`, and `GET /api/governance`. Accepts only known query parameters, each once (`/api/governance` accepts none). Returns explicit 400/404/405 errors. |
| `src/dashboard.js` | Builds summary cards, daily chart series, services, and recent deploys from the data file. Validates the optional `team` filter with `ValidationError`. |
| `src/delivery-data.json` | Synthetic, deterministic data: 3 teams, 6 services, 50 deploys (Nov 28 to Dec 11, 2026), a holiday freeze window, and per-service rollback-plan flags. The last two are unused until the live feature. One deploy note contains markup to demonstrate safe rendering. |
| `public/index.html` | Accessible dashboard: team filter, stat cards, hand-built SVG chart, services table, recent-deploys feed. Renders only with DOM APIs and `textContent`. No remote scripts or telemetry. |
| `src/governance.js`, `src/governance-data.json` | Governance summary for `/governance`: synthetic org usage, budgets, agent-vs-human PR trend, and audit events, plus metrics read from this repo's inventory and exception register. |
| `public/governance.html` | Governance metrics page; every panel is labelled "synthetic org" or "this repo". DOM APIs and `textContent` only. |
| `governance/agent-inventory.json` | Inventory of every instruction, agent, skill, hook, and agent tool: owner, tools, data, network, credentials, risk, review interval. |
| `governance/exceptions.json` | Policy exception register; CI rejects active exceptions that are self-approved, unowned, uncompensated, over 90 days, or expired. |
| `governance/rulesets/*.json` | Export of the `Governed main` ruleset and an organization-ready variant with a `merge_queue` rule. Not applied automatically. |
| `tools/policy-checks.mjs` | Policy-as-code checks used by tests and the report: inventory, CODEOWNERS coverage, workflow permissions, SHA pinning, `merge_group`. |
| `tools/governance-report.mjs` | `npm run governance:report`: read-only `gh api` comparison of live settings with the governance goals. Add `--json` or `--strict`. |
| `test/governance.test.js` | Inventory, ownership, workflow, exception, metrics, and live-report rule tests. |
| `test/dashboard.test.js` | Dashboard summary, filter, and invalid-option regression cases. |
| `test/server.test.js` | Real localhost HTTP tests on an ephemeral port. |
| `test/integrations.test.js` | MCP protocol/tool behavior and metadata-only hook logging. |
| `scripts/check.js` | Checks JavaScript syntax and parses JSON. Skips git data, dependencies, and generated evidence. |

The service is stateless: there is no database to seed/reset and no credential.
`docs/demo-change.md` defines the intentionally unimplemented change-freeze and release-status feature.
Implement it only on a fresh demo branch, leaving main as a repeatable baseline.

## 2. Copilot customizations

Open this clone in your supported, entitled Copilot client. Confirm enterprise/org
policies permit the selected experience. Inspect the client's discovered
customizations and actual tools; file presence alone is not proof of loading.

| File | Activation / behavior |
|---|---|
| `.github/copilot-instructions.md` | Repository-wide behavioral guidance for supporting clients: conventions, validation, evidence, and no weakening controls. |
| `.github/instructions/tests.instructions.md` | `applyTo: "test/**/*.js"` adds testing guidance for matching files. |
| `.github/instructions/review.instructions.md` | Applies to service/UI files; focuses review on validation, unsafe rendering, logging, and evidence. |
| `.github/agents/planner.agent.md` | Manually select **Governance planner**; tools are read/search only. Produces a plan, not edits. |
| `.github/agents/implementer.agent.md` | Manually select **Governed implementer**; read/search/edit/execute. Command execution is broad within the runtime's identity. |
| `.github/agents/reviewer.agent.md` | Manually select **Evidence reviewer**; read/search only. Supply the actual diff/output if it cannot retrieve them. |
| `.github/skills/release-evidence/SKILL.md` | Reusable handoff procedure; ask the implementer to use it. No tool pre-approvals or new permissions. |
| `.github/hooks/evidence.json` | Supporting CLI/cloud surfaces run the postToolUse script; policies/trust can prevent repository hook loading. |
| `scripts/audit-hook.mjs` | Appends only timestamp/tool name to ignored `.demo-evidence/tools.jsonl`. Requires Node on PATH and repository-root working directory. |

No model is pinned, no plugin is installed, and no approval-bypass flag is used.
Instructions and skills are guidance. Tool-profile restrictions are not an OS
sandbox. Repository-owned hooks and logs are editable and are not durable audit infrastructure.

### Hook setup and verification

Inspect the JSON and script before allowing the client to load them.
In a supported client, perform a harmless read and inspect the log.
To exercise the script separately:

```bash
printf '%s\n' '{"toolName":"view","toolArgs":{"path":"README.md"}}' \
  | node scripts/audit-hook.mjs
cat .demo-evidence/tools.jsonl
```

This standalone command does not prove automatic discovery. The optional
`DEMO_AUDIT_DIR` environment variable selects a log directory, primarily for isolated tests;
it is not needed for the talk. No prompts, arguments, or tool results are retained.
Cloud-job filesystem output is ephemeral.

## 3. Optional MCP integration

MCP is deliberately **not auto-enabled**. Nothing starts merely because this repo is cloned.
Follow [docs/mcp.md](docs/mcp.md) for the exact local VS Code example and protocol fallback.
Use the chosen client's supported MCP setup UI for other surfaces.

| Artifact | Configuration |
|---|---|
| `tools/control-catalog.mjs` | Small line-delimited JSON-RPC/MCP stdio server; initialize/ping/list/call only. Run with `node tools/control-catalog.mjs`. |
| `fixtures/controls.json` | Three synthetic records: merge-review, release-approval, agent-boundary. |
| Tool | `training-controls/get_control`, with a known control `id`. Read-only implementation; no filesystem paths accepted as input. |
| Credentials/network | None. No external API or live GitHub queries. |

Returned data is a static reference, not proof of live settings and not an instruction
to trust. A read-only tool does not sandbox its server's execution identity.

## 4. GitHub Actions

All workflow definitions are in `.github/workflows/`. They require Actions to be
enabled and the referenced actions to be allowed. Default token permission is read-only;
only publishing/code-scanning jobs receive their required additional permissions.
Actions are pinned to immutable revisions; Dependabot checks them weekly.

| Workflow | Trigger | Configuration / output |
|---|---|---|
| `ci.yml` / Verify | PRs and main pushes | Node 24; `npm ci --ignore-scripts`; `npm run verify`; check name `verify`. |
| `codeql.yml` / CodeQL | PRs, main pushes, weekly | JavaScript/TypeScript analysis, no build; `security-events: write` for results; job check `CodeQL`. |
| `pages.yml` / Publish presenter runbook | docs/workflow changes on main, manual | Publishes only `docs/`; needs Pages source set to GitHub Actions; uses `github-pages` environment. Does not publish the Node service. |
| `release-rehearsal.yml` / Release rehearsal | Manual on main only | Re-verifies selected main revision, then waits on `production-demo` if live protections are configured. Writes/upload evidence; deploys nothing. |
| `scripts/release-evidence.mjs` | Called only by rehearsal | Requires Actions revision/run/repository context on main; writes `.demo-evidence/release.json`. Artifact retention is seven days. |
| `.github/dependabot.yml` | Weekly | Opens GitHub Actions dependency updates. Updates still need review and checks. |

CodeQL on a private fork requires the appropriate entitlement. Verify current
feature availability before using the public repository's behavior as a plan guarantee.
The rehearsal's `if` condition skips non-main runs; it is not a production deployment gate.

## 5. Hosted repository settings (not copied by git)

The initial hosted setup is intended to use the following values. Verify the
live state before each talk using the read-only commands below; a clone/fork has
none of these controls just because the files exist.

| Setting | Demo baseline |
|---|---|
| Repository | `beardofedu/copilot-governance-sdlc-demo`, public; synthetic source only. |
| Default branch | `main`. |
| Actions default token | Read-only; workflows cannot approve PRs. |
| Pages | GitHub Actions source; docs-only artifact; HTTPS. |
| Main ruleset | `Governed main`, active, target default branch; intended to have no bypass actors (on 2026-12-09 the live ruleset listed one, `@beardofedu` always, so the report shows a GAP); block deletion/force-push; PR required; stale approvals dismissed; CODEOWNER review; one human approval; conversations resolved; `verify` and `CodeQL` required and branch up to date. |
| CODEOWNERS | `.github/CODEOWNERS` names `@beardofedu`; forks must name an eligible owner with write access. |
| Release environment | `production-demo`; required reviewer `@beardofedu`; custom branch policy `main`; administrators cannot bypass; no secrets. |
| Merge queue | Not available to personal-account repositories. `ci.yml` and `codeql.yml` already run on `merge_group`; import `governance/rulesets/governed-main-merge-queue.json` in an organization-owned copy. |
| Copilot code review rule | The live ruleset also requests Copilot review on push. It is advisory and does not count as the required approval. |
| Solo review caveat | Self-review is allowed for the release interaction demo. This is **not separation of duties**. Use another reviewer and prevent self-review to demonstrate that property. A PR author still cannot approve their own PR. |
| Copilot entitlement/policies | Depend on the presenting account and organization; no enterprise policy is changed by this kit. |
| MCP | No hosted external connector configured. Optional local catalog only. |

The synthetic app recommends two reviews for high risk; the default GitHub
ruleset requires one globally. The application does not implement risk-conditional
GitHub rules. Explain the difference, or configure two global approvals if enough
eligible reviewers are available.

### Inspect the actual hosted configuration

These commands read settings only. They require a signed-in GitHub CLI account
with appropriate access; they do not enable or modify a control.

The quickest check is `npm run governance:report`, which reads the same settings
and prints PASS, GAP, INFO, or UNKNOWN per governance goal. The raw commands:

```bash
gh repo view beardofedu/copilot-governance-sdlc-demo \
  --json url,visibility,defaultBranchRef
gh api repos/beardofedu/copilot-governance-sdlc-demo/rulesets
# Use the returned ruleset ID to inspect all rules:
# gh api repos/beardofedu/copilot-governance-sdlc-demo/rulesets/ID
gh api repos/beardofedu/copilot-governance-sdlc-demo/environments/production-demo
gh api repos/beardofedu/copilot-governance-sdlc-demo/environments/production-demo/deployment-branch-policies
gh api repos/beardofedu/copilot-governance-sdlc-demo/actions/permissions/workflow
gh api repos/beardofedu/copilot-governance-sdlc-demo/pages
gh run list --repo beardofedu/copilot-governance-sdlc-demo --limit 8
```

For activation or reproduction, use the UI procedure in [docs/admin-setup.md](docs/admin-setup.md).
An environment mentioned by a workflow can be automatically created **without
review protection**; always inspect the required reviewer. GitHub Pages has
a separate environment from the production-demo rehearsal.

## 6. Reproduce in a fork / another account

1. Fork or clone/publish under the target account; keep the baseline code unchanged.
2. Replace CODEOWNERS with a valid write-access user/team; update repository/Pages
   links in README, SETUP, docs, and the local app footer.
3. Enable Actions, check permitted actions, and verify CodeQL entitlement.
4. Run Verify and CodeQL once so the real check names are available.
5. Activate main ruleset and environment protections using the administrator guide.
6. Enable Pages with Actions, then run Publish presenter runbook manually.
7. Confirm Copilot client discovery and permitted tools; enable MCP only if wanted.
8. Invite a second human, open a demo feature PR, and rehearse the real required
   approval. Do not waive it when the only available person is the author.
9. Run the release rehearsal from main. Observe waiting and real approval; download
   the artifact. It is still only a rehearsal, never a deployment.

## 7. Preparation artifacts and reset

| File | Purpose |
|---|---|
| `docs/index.html` | Full presenter script, prompts, pacing, expected results, fallback routes, and close. |
| `docs/demo-change.md` | Bounded live feature and first failing test. |
| `docs/coverage.md` | The twelve governance goals mapped to runbook sections, files, and live or walkthrough mode. |
| `docs/governance-layers.md`, `agent-config-ownership.md`, `merge-queue.md`, `least-privilege.md`, `audit-and-exceptions.md`, `metrics.md`, `maturity.md` | One reference per goal area, each with demo steps and sources. |
| `docs/control-map.md` | Guidance versus enforcement, owners, evidence, limitations. |
| `docs/evidence-template.md` | Actual revision/run/review evidence, not assumed success. |
| `docs/exception-template.md` | Time-bound exception tabletop; does not grant a bypass. |
| `docs/incident.md` | Synthetic incident and human-led recovery discussion. |
| `docs/source-review.md` | Dated official product references and recent changes. |
| `.github/ISSUE_TEMPLATE/change.yml` | Structured issue form for acceptance criteria and risk. |
| `.github/pull_request_template.md` | Review/evidence handoff; checkboxes are not enforcement. |

Stop servers; close only the temporary PRs you created; keep main protected and
start another demo on a fresh branch. Remove optional local MCP setup after use.
Review only known generated `.demo-evidence/` files before deleting them.
Do not reset or overwrite another person's work. No database or production
resource needs cleanup; no credentials are required by the baseline.

## 8. Troubleshooting

| Symptom | Check |
|---|---|
| Port in use | Choose another PORT; do not terminate an unknown process. |
| Agent/skill missing | Client support, selected repository, workspace admission, customization policies, file discovery. Use manual profile selection. |
| No hook log | Node on PATH, supported surface, repository-root cwd, permitted hook discovery. Standalone test is not discovery evidence. |
| MCP unavailable | Optional entry enabled, reviewed startup approved, correct resolved path, Node on PATH. Use the local protocol fallback. |
| PR cannot merge | Required approval, owner eligibility, check contexts, new commits dismissing approvals, up-to-date requirement. Do not disable the gate. |
| Release does not wait | Inspect actual environment required reviewers; a workflow name is not protection. |
| Release skips | Dispatch from main; inspect the run's actual selected ref. |
| Pages 404/fails setup | Enable Pages with GitHub Actions, then rerun the publishing workflow; use docs/index.html locally meanwhile. |
| Cloud agent cannot reach a host | Verify its firewall and the exact process covered; don't disable the firewall to finish the talk. |

For broader administrator controls and verification examples, see
[Awesome Copilot Governance](https://github.com/beardofedu/awesome-copilot-governance).
It is a companion community resource; the official source ledger is in this repo.
