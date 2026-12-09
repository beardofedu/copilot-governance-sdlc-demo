# Coverage: twelve governance goals, demonstrated in this repository

Each goal maps to a runbook section, the files to open, and something the
audience can observe. "Walkthrough" means a settings or file tour rather than a
live enforcement result; say so out loud when presenting.

| # | Goal | Runbook section | Demonstrate with | Live or walkthrough |
|---|---|---|---|---|
| 1 | How autonomous agents change development risk, scale, and accountability | [Why agents change the risk](https://beardofedu.github.io/copilot-governance-sdlc-demo/#why) | Governance metrics page (`/governance`): agent PR volume, review time, independent-approval rate | Synthetic data, live page |
| 2 | Enterprise, organization, repository, and team-level governance | [Governance layers](https://beardofedu.github.io/copilot-governance-sdlc-demo/#layers) | [Governance layers](governance-layers.md) matrix mapped to files in this repo | Walkthrough plus repo files |
| 3 | Copilot policies, available models, and agent access | [Governance layers](https://beardofedu.github.io/copilot-governance-sdlc-demo/#layers) | [Policy walkthrough](governance-layers.md#copilot-policies-models-and-agent-access) and the client's agent picker and tool list | Walkthrough; settings require an org or enterprise |
| 4 | Custom agents, instructions, skills, tools, and MCP servers | [Plan](https://beardofedu.github.io/copilot-governance-sdlc-demo/#plan), [Customize](https://beardofedu.github.io/copilot-governance-sdlc-demo/#customize), [Hooks + MCP](https://beardofedu.github.io/copilot-governance-sdlc-demo/#optional) | `.github/agents/`, `.github/instructions/`, `.github/skills/`, `.github/hooks/`, `tools/control-catalog.mjs` | Live |
| 5 | Ownership and approval requirements for agent configuration | [Own agent configuration](https://beardofedu.github.io/copilot-governance-sdlc-demo/#ownership) | `governance/agent-inventory.json`, `.github/CODEOWNERS`, failing `npm test` for an unregistered agent | Live |
| 6 | Branch rulesets, protected branches, required status checks | [Verify](https://beardofedu.github.io/copilot-governance-sdlc-demo/#verify), [Review](https://beardofedu.github.io/copilot-governance-sdlc-demo/#review) | `Governed main` ruleset, `npm run governance:report`, `governance/rulesets/governed-main.json` | Live |
| 7 | CODEOWNERS approval and independent human review | [Review](https://beardofedu.github.io/copilot-governance-sdlc-demo/#review) | Merge box on the demo PR, report findings for bypass actors and self-review | Live |
| 8 | Merge queues and deployment environments | [Merge queue](https://beardofedu.github.io/copilot-governance-sdlc-demo/#merge-queue), [Release](https://beardofedu.github.io/copilot-governance-sdlc-demo/#release) | `merge_group` triggers in `ci.yml` and `codeql.yml`, `governance/rulesets/governed-main-merge-queue.json`, `production-demo` environment | Environment live; merge queue walkthrough (needs an organization-owned repo) |
| 9 | Least-privilege permissions, secrets management, network controls | [Least privilege](https://beardofedu.github.io/copilot-governance-sdlc-demo/#boundaries) | [Least privilege](least-privilege.md), workflow `permissions`, report findings for token, secrets, push protection | Live settings, walkthrough for network |
| 10 | Auditing agent activity and managing policy exceptions | [Audit and exceptions](https://beardofedu.github.io/copilot-governance-sdlc-demo/#audit) | [Audit and exceptions](audit-and-exceptions.md), `governance/exceptions.json`, hook log, PR timeline, deployment approvals | Live repo evidence; org audit log walkthrough |
| 11 | Costs, agent inventories, governance metrics | [Measure](https://beardofedu.github.io/copilot-governance-sdlc-demo/#measure) | `/governance` page, `npm run governance:report`, [Metrics](metrics.md) | Live; costs synthetic |
| 12 | Governance maturity recommendations and Q&A | [Maturity and Q&A](https://beardofedu.github.io/copilot-governance-sdlc-demo/#maturity) | [Maturity](maturity.md) level-up actions, per-stage Q&A in the runbook | Discussion |

Runbook links open the published presenter runbook. Offline, open `docs/index.html`
and use the same section anchors.
