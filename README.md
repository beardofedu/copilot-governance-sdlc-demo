# Copilot governance: one change across the SDLC

A runnable delivery dashboard with synthetic data, plus an instructor demonstration kit.
Follow one requirement from issue to plan, code, tests, review, release rehearsal,
and incident learning. No real data, cloud account, API credential, or npm dependency is required.

**Start here: [Presenter runbook](https://beardofedu.github.io/copilot-governance-sdlc-demo/)** |
[Complete setup and configuration](SETUP.md) |
[Local HTML runbook](docs/index.html) |
[Training course](https://beardofedu.github.io/copilot-governance-practices-training/) |
[Awesome Copilot Governance](https://github.com/beardofedu/awesome-copilot-governance)

![One change across the SDLC. Plan: planner agent (Copilot guidance), issue form (evidence). Code: Copilot instructions, implementer agent, skills (guidance). Integrate: read-only MCP (guidance), tool hook log (evidence). Verify: required CI checks and CodeQL (GitHub enforcement), reviewer agent (guidance). Merge: ruleset, CODEOWNERS, human approval (enforcement). Release: protected environment, required reviewer (enforcement). Operate: incident review, evidence and expiry (evidence).](docs/images/sdlc-controls.png)

Purple items guide Copilot's behavior, green items are GitHub settings that block an action
until satisfied, and blue items produce evidence. The table below uses the same stages and labels and links to the files to open.

## Five-minute start

```bash
git clone https://github.com/beardofedu/copilot-governance-sdlc-demo.git
cd copilot-governance-sdlc-demo
npm ci --ignore-scripts
npm run verify
npm start
```

Requires Node.js 24+ and npm. Open http://127.0.0.1:3000 to see the **Delivery dashboard**:
six fake services, 50 fake deploys over 14 days, a deploys-per-day chart, a services table,
and a recent-deploys feed, filterable by team. Stop with Ctrl+C. `PORT=3001 npm start` chooses another port.
The app binds only to loopback, stores nothing, and makes no outbound calls.
The API is `GET /api/dashboard` (optional `team` query parameter); health is `GET /health`.
The **Governance metrics** page is at `/governance` (data at `GET /api/governance`).
`npm run governance:report` compares this repository's live settings with the governance goals, read-only.

```bash
curl -sS 'http://127.0.0.1:3000/api/dashboard?team=payments'
```

## What you can show

🟣 Copilot guidance (shapes behavior) · 🟢 GitHub enforcement (blocks actions) · 🔵 Evidence (proves what happened)

| # | Stage | Controls (as in the image) | Where to find them | What to explain |
|---|---|---|---|---|
| 1 | **Plan** | 🟣 Planner agent<br>🔵 Issue form | [`planner.agent.md`](.github/agents/planner.agent.md), [`change.yml`](.github/ISSUE_TEMPLATE/change.yml), [demo requirement](docs/demo-change.md) | Clear acceptance criteria precede autonomous execution. |
| 2 | **Code** | 🟣 Copilot instructions<br>🟣 Implementer agent<br>🟣 Skills | [`copilot-instructions.md`](.github/copilot-instructions.md), [path instructions](.github/instructions/), [`implementer.agent.md`](.github/agents/implementer.agent.md), [release-evidence skill](.github/skills/release-evidence/SKILL.md), [service](src/) and [UI](public/index.html) | Instructions and skills shape behavior and reuse procedures; they grant no new authorization. Permissions and platform gates enforce boundaries. |
| 3 | **Integrate** | 🟣 Read-only MCP<br>🔵 Tool hook log | [Optional MCP catalog](docs/mcp.md) ([`control-catalog.mjs`](tools/control-catalog.mjs)), [post-tool hook](.github/hooks/evidence.json) | One read-only tool, static data, no credentials; server output is untrusted. The hook records tool names locally, not a complete or tamper-resistant audit trail. |
| 4 | **Verify** | 🟢 Required CI checks<br>🟢 CodeQL<br>🟣 Reviewer agent | [Tests](test/), [`ci.yml`](.github/workflows/ci.yml) (`verify`), [`codeql.yml`](.github/workflows/codeql.yml), [`reviewer.agent.md`](.github/agents/reviewer.agent.md), [PR template](.github/pull_request_template.md) | `verify` and `CodeQL` block merge because the ruleset requires them. AI review is advisory; tests prove only the cases exercised. |
| 5 | **Merge** | 🟢 Ruleset<br>🟢 CODEOWNERS<br>🟢 Human approval | `Governed main` ruleset (live setting, see [SETUP.md](SETUP.md)), [`CODEOWNERS`](.github/CODEOWNERS) | A file does not enforce approval until the ruleset setting is active. |
| 6 | **Release** | 🟢 Protected environment<br>🟢 Required reviewer | [`release-rehearsal.yml`](.github/workflows/release-rehearsal.yml), `production-demo` environment (live setting), [evidence template](docs/evidence-template.md) | Human approval gates a job; the job deploys nothing. |
| 7 | **Operate** | 🔵 Incident review<br>🔵 Evidence + expiry | [Synthetic incident](docs/incident.md), [exception template](docs/exception-template.md), [evidence template](docs/evidence-template.md) | Keep ownership, rollback, evidence, and expiry visible. |

### Twelve governance goals

The runbook also covers agent risk and scale, governance layers, Copilot policies and
models, agent-configuration ownership, rulesets, CODEOWNERS, merge queues and
environments, least privilege, audit and exceptions, costs and metrics, and maturity.
See [docs/coverage.md](docs/coverage.md) for where each goal is demonstrated and
which parts are walkthroughs in a personal-account repository.

## Before presenting

- Read [SETUP.md](SETUP.md) for the complete file-by-file configuration inventory,
  local setup, hosted settings, optional integrations, fork reproduction, and troubleshooting.
- In this repository the `Governed main` ruleset and the `production-demo` required
  reviewer (`@beardofedu`) are **already active** (run `npm run governance:report` for
  current gaps, such as a ruleset bypass actor); re-verify them with the commands in
  [SETUP.md](SETUP.md). Git clones and forks do **not** copy these settings, so forks must
  complete [administrator setup](docs/admin-setup.md).
- Invite a second human with write access for a real approval demonstration.
  CODEOWNER `@beardofedu` must be replaced with a valid owner in forks.
- Check feature availability in the actual account: Copilot entitlement/policies,
  supported client, Actions, code scanning, rulesets, and environments.
- Read the [control map](docs/control-map.md) and [dated source review](docs/source-review.md).
- Keep a clean demo branch and a passing baseline ready. The change-freeze and
  release-status feature in [docs/demo-change.md](docs/demo-change.md) is intentionally
  **not implemented** on main; that is the audience's feature request.
- Use the rendered runbook offline by opening `docs/index.html` if Pages is unavailable.
  Its relative source links are designed for Pages; use the repository links when viewing it as a file.

## Optional customizations

Open the clone in a supported Copilot client. Select **Governance planner**,
**Governed implementer**, or **Evidence reviewer**. File presence is not proof that
the current client loaded it: inspect the client's customizations/tools view.
Use manual selection where available; do not rely on automatic routing in a live talk.

Hooks live in `.github/hooks/evidence.json`. The script needs Node.js on PATH.
When supported and admitted by the client, it appends only timestamps and tool names
to ignored `.demo-evidence/tools.jsonl`. Direct script execution proves script behavior,
not automatic hook discovery. Logs in cloud jobs are ephemeral; do not call them durable audit evidence.

For MCP, follow [the optional setup](docs/mcp.md). It is deliberately not auto-enabled,
so cloning the repository never silently starts a tool server.

## Safety and scope

This is teaching code, not a production dashboard. It has no authentication or
persistence and should not be exposed publicly. All services, people, and deploys are fake,
and nothing the dashboard shows approves, blocks, or performs a deployment.
The static site and metadata hook use no telemetry service.

The [source review](docs/source-review.md) records official references checked
December 8, 2026. Re-check fast-moving product behavior before each delivery.
Community references are not official GitHub documentation.

## License

MIT; see [LICENSE](LICENSE).
