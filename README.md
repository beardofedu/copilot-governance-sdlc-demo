# Copilot governance: one change across the SDLC

A runnable, synthetic release-readiness service and instructor demonstration kit.
Follow one requirement from issue to plan, code, tests, review, release rehearsal,
and incident learning. No real data, cloud account, API credential, or npm dependency is required.

**Start here: [Presenter runbook](https://beardofedu.github.io/copilot-governance-sdlc-demo/)** |
[Complete setup and configuration](SETUP.md) |
[Local HTML runbook](docs/index.html) |
[Training course](https://beardofedu.github.io/copilot-governance-practices-training/) |
[Awesome Copilot Governance](https://github.com/beardofedu/awesome-copilot-governance)

![One change across the SDLC. Plan: planner agent (Copilot guidance), issue form (evidence). Code: Copilot instructions, implementer agent, skills (guidance). Integrate: read-only MCP (guidance), tool hook log (evidence). Verify: required CI checks and CodeQL (GitHub enforcement), reviewer agent (guidance). Merge: ruleset, CODEOWNERS, human approval (enforcement). Release: protected environment, required reviewer (enforcement). Operate: incident review, evidence and expiry (evidence).](docs/images/sdlc-controls.png)

Purple items guide Copilot's behavior, green items are GitHub settings that block an action
until satisfied, and blue items produce evidence. The table below maps each stage to the files to open.

## Five-minute start

```bash
git clone https://github.com/beardofedu/copilot-governance-sdlc-demo.git
cd copilot-governance-sdlc-demo
npm ci --ignore-scripts
npm run verify
npm start
```

Requires Node.js 24+ and npm. Open http://127.0.0.1:3000 and compare a staging change
with a simulated production change. Stop with Ctrl+C. `PORT=3001 npm start` chooses another port.
The app binds only to loopback, stores nothing, and makes no outbound calls.
The API is `POST /api/assessments`; health is `GET /health`.

```bash
curl -sS http://127.0.0.1:3000/api/assessments \
  -H 'Content-Type: application/json' \
  -d '{"title":"Release report","environment":"production","databaseMigration":false,"customerData":false}'
```

## What you can show

| SDLC stage | Working artifact | What to explain |
|---|---|---|
| Discover / plan | Issue form, [demo requirement](docs/demo-change.md), planner agent | Clear acceptance criteria precede autonomous execution. |
| Implement | Service, UI, repository and path instructions, implementer agent | Instructions shape behavior; permissions and platform gates enforce boundaries. |
| Reuse context | Release-evidence skill | Skills are reusable procedures, not new authorization. |
| Integrate | Optional local MCP catalog | One read-only tool, static data, no credentials; server output is untrusted. |
| Observe agent work | Metadata-only post-tool hook | Records tool names locally, not a complete or tamper-resistant audit trail. |
| Verify / review | Built-in tests, CI, CodeQL, reviewer agent, PR template | AI review is advisory; tests prove only the cases exercised. |
| Protect merge | CODEOWNERS and live ruleset setup | A file does not enforce approval until the setting is active. |
| Rehearse release | Manual environment-gated workflow and evidence artifact | Human approval gates a job; the job deploys nothing. |
| Operate / improve | Synthetic incident, exception and evidence templates | Keep ownership, rollback, evidence, and expiry visible. |

## Before presenting

- Read [SETUP.md](SETUP.md) for the complete file-by-file configuration inventory,
  local setup, hosted settings, optional integrations, fork reproduction, and troubleshooting.
- Complete [administrator setup](docs/admin-setup.md), especially the main ruleset and
  `production-demo` required reviewer. Git clones and forks do **not** copy these settings.
- Invite a second human with write access for a real approval demonstration.
  CODEOWNER `@beardofedu` must be replaced with a valid owner in forks.
- Check feature availability in the actual account: Copilot entitlement/policies,
  supported client, Actions, code scanning, rulesets, and environments.
- Read the [control map](docs/control-map.md) and [dated source review](docs/source-review.md).
- Keep a clean demo branch and a passing baseline ready. The rollback-plan feature
  is intentionally **not implemented** on main; that is the audience's feature request.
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

This is teaching code, not a production policy engine. It has no authentication or
persistence and should not be exposed publicly. Its policy response is illustrative:
two suggested application approvals do not automatically configure two GitHub reviews.
The static site and metadata hook use no telemetry service.

The [source review](docs/source-review.md) records official references checked
December 8, 2026. Re-check fast-moving product behavior before each delivery.
Community references are not official GitHub documentation.

## License

MIT; see [LICENSE](LICENSE).
