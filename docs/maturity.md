# Governance maturity: where you are and what to do next

Assess one real repository, not the whole enterprise. Use the evidence column to
avoid self-assessing on intent.

| Level | Looks like | Evidence | To reach the next level |
|---|---|---|---|
| 1. Ad hoc | Agents in use; owners, permissions, and review vary by team | No inventory; instructions treated as controls | Inventory every agent, instruction, skill, hook, and MCP server with an owner. Turn on a ruleset requiring PRs and one approval on the default branch. |
| 2. Defined | Approved patterns and owners exist; coverage uneven | Inventory exists; CODEOWNERS covers `.github/`; some required checks | Require code-owner review and the checks that matter. Protect the release environment with a reviewer. Set read-only default tokens. Write the exception process down. |
| 3. Enforced | Rulesets, environments, least-privilege tokens, and an exception register protect critical repos | Report shows no gaps on rulesets, environments, token, secret scanning; exceptions time-bound | Remove standing bypass actors. Prevent environment self-review. Add a merge queue on busy branches. Automate the inventory and exception checks in CI. Define metrics with owners. |
| 4. Measured | Usage, cost, review load, drift, and exceptions drive changes | Metrics reviewed on a cadence; policy changes traced to evidence | Review agent configuration on the inventory schedule. Retire unused agents. Feed incidents back into tests and rules. Re-check product changes each quarter. |

This demo repository sits between 3 and 4: inventory and exception checks run in CI,
and the report finds four open gaps (bypass actor, environment self-review allowed,
all actions allowed, SHA pinning not enforced by setting). Name them; do not hide them.

## Q&A bank

**Is an instruction file a control?** No. It shapes behavior. Rulesets, permissions, and environments enforce.

**Can an agent approve its own PR?** Not as the required human approval. Copilot code review comments; the ruleset counts human approvals, and authors cannot approve their own PRs.

**Who is accountable for agent-written code?** The human owner and reviewers of the repository and change.

**Why a merge queue if checks are required?** Required checks tested against an old base. A queue tests the combination that will actually land, which matters as agent PR volume grows.

**How do we stop someone adding an unapproved MCP server?** Repository: inventory check plus CODEOWNERS review. Enterprise: MCP allowlist in managed settings. Both, because they cover different surfaces.

**Does the audit log capture prompts?** Not local client session data. Plan for that gap explicitly.

**What makes an exception healthy?** Owner, independent approver, compensating controls, evidence, and an expiry that CI enforces.

**What should we measure first?** Inventory coverage, standing bypass actors, and independent-approval rate for agent PRs.
