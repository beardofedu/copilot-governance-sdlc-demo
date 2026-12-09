# Administrator preflight

Do this before the audience arrives. These are live GitHub settings, not files that
magically activate when committed. A fork needs its own setup.

> **Live status — `beardofedu/copilot-governance-sdlc-demo` (verified 2026-12-09 via REST API):**
> the `Governed main` ruleset (ID 29067682) is **Active** on the default branch. It currently
> lists one bypass actor (`@beardofedu`, always), which differs from the baseline below;
> removing it is the owner's decision. `npm run governance:report` reports it as a GAP. Also, `production-demo` requires reviewer `@beardofedu` with a `main`-only
> branch policy. Sections 3–4 below are for forks/recreations or re-verification only.
> Re-check with `npm run governance:report` or the commands in [SETUP.md](../SETUP.md) before presenting.

## 1. Access and feature availability

- Confirm this repository's visibility and the organization's approved use of Copilot.
- Enable Actions with permitted actions and read-only default token permissions.
- Confirm cloud agent is allowed for this repository and the presenting user if showing it.
  Local IDE/CLI work remains the fallback.
- In a public repository, CodeQL code scanning is available without a private-repository
  Code Security license. For a private copy, verify entitlement and enablement first.
- Confirm rulesets and environment protection are supported for the plan/visibility.
- Do not add production secrets, org tokens, or real external services.

## 2. Establish the baseline

Push main and wait for `verify` and `CodeQL` to pass in Actions.
Enable GitHub Pages with **GitHub Actions** as the source, then run
**Publish presenter runbook**. Pages publishes only `docs/`, not the live Node service.
Never describe a green CodeQL run as proof the code has no vulnerabilities.

## 3. Protect main

Settings > Rules > Rulesets > New branch ruleset:

- Name: `Governed main`; enforcement: **Active**.
- Target the default branch. No bypass actors for the teaching baseline.
- Require a pull request before merging, at least **one human approval**, and code-owner review.
- Dismiss stale approvals when new commits are pushed.
- Require conversation resolution.
- Require status checks `verify` and `CodeQL`. Choose the actual check names and
  GitHub Actions integration shown after the baseline run; do not guess a context.
- Organization-owned copies only: add **Require merge queue** (see
  [merge-queue.md](merge-queue.md)); both required workflows already run on `merge_group`.
  `governance/rulesets/governed-main-merge-queue.json` can be imported as a starting point.
- Block deletion and force pushes.

The synthetic app suggests two approvals for high risk. The baseline GitHub ruleset
requires one; explain that risk-conditional two-person enforcement is **not configured**
by the application. You may set two globally if enough reviewers are available.
Account for documented additional approvals on unattributed cloud-agent PRs.

Inspect CODEOWNERS on the base branch. `@beardofedu` must have write access; a fork
owner must replace it. CODEOWNER rules do not stop local edits and do not by themselves require approval.

An author cannot approve their own PR. A second human with write access is needed
to complete the merge demo. Do not disable the rule just to keep the presentation moving.

## 4. Protect the release rehearsal

Settings > Environments > New environment: `production-demo`.

- Add a real required reviewer. Use a second person and prevent self-review when
  demonstrating separation of duties.
- Limit deployment branches to `main`.
- Disable administrator protection-rule bypass if available and appropriate.
- Leave secrets empty.

For a solo demonstration, a named reviewer with self-review allowed can illustrate
the wait/approve interaction, but explicitly say it does **not** demonstrate separation
of duties. The workflow never deploys an application either way.

**Important:** a workflow referencing a nonexistent environment can create an
unprotected environment. Inspect its actual reviewer settings before running the demo.

## 5. Agent, hooks, and MCP

- Inspect the three custom agent profiles and actual available tools in the chosen client.
  The planner/reviewer expose read/search only. The implementer has broad command execution.
- Confirm instruction discovery; path-specific instructions apply only to matching files.
- Confirm the `release-evidence` skill appears. A skill does not add permissions.
- Test hook loading in the selected client; enterprise customization policy can block
  repository hooks. The direct script test is only a deterministic fallback.
- MCP is optional and not enabled automatically. See [MCP setup](mcp.md).
- Configure cloud-agent network policy separately from MCP credentials and server permissions.
  The cloud firewall does not directly cover all MCP server processes or setup steps.

## 6. Rehearse without faking evidence

Open a feature PR. Show passing checks plus an outstanding required approval;
inspect the merge box or API merge state. Do not merge without the real reviewer.
Run **Release rehearsal** from main, show **Waiting**, obtain the actual approval,
then download `release-evidence-<sha>`. If no approval is available, leave it waiting
and show the script as a code walkthrough, not a completed deployment.

Record the actual URLs/revision and unavailable evidence in [the evidence template](evidence-template.md).
Inspect account audit logs only if authorized; agent sessions, Actions logs,
deployment review, and external MCP logs are separate evidence sources.

## Cleanup and reset

Stop localhost servers. Close only the demo PRs you created; keep main's controls
enabled. Start another talk on a fresh branch from unchanged main. Do not reset
or overwrite someone else's branch. Review local `.demo-evidence/` and delete its
specific generated files when no longer needed. Revoke any optional test credentials.
Rehearsal artifacts expire after seven days.
