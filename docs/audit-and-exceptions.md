# Auditing agent activity and managing policy exceptions

## Where agent evidence lives

| Source | What it shows | Limits |
|---|---|---|
| Enterprise and organization audit log | Copilot plan, policy, and license changes; agent activity on GitHub.com. Search `action:copilot`. | Does **not** include client session data such as local prompts. Requires owner access. |
| Pull request timeline | Who assigned the agent, commits, reviews, approvals, merge | Per PR; correlate with the audit log for org-wide views |
| Agent session logs | What a cloud agent did in its session | Surface-specific retention; check current docs |
| Actions run logs | Workflow steps, `merge_group` runs, release rehearsal | Retention set by repository or organization |
| Deployment review | Who approved a protected environment and when | Only for jobs that target a protected environment |
| Repository hook log | `.demo-evidence/tools.jsonl`: tool name and timestamp | Local, editable, not tamper-resistant; ephemeral in cloud jobs |
| Governance report | Point-in-time read of live settings | Not historical; rerun and store output with the evidence pack |

## Demonstration

1. Run the hook fallback from the runbook and show `tools.jsonl` contains no arguments.
2. Open the demo PR timeline: show the author, Copilot review comments, the human approval.
3. Run `npm run governance:report` and read the goal 10 findings: latest release rehearsal
   approval (or that it is still waiting), and where the audit log would be for an organization.
4. Show the evidence trail panel on `/governance` (synthetic) to illustrate the kinds of
   events an organization would correlate.

## Exception lifecycle

`governance/exceptions.json` is the register. `test/governance.test.js` and the report
fail an **active** exception that:

- has no owner or approver;
- was approved by its own requester;
- has no compensating controls;
- lasts longer than 90 days or expires before approval;
- has passed its expiry date.

Lifecycle: request with scope and reason, independent approval, compensating controls,
time-bound expiry, evidence, then close or re-approve. Use `docs/exception-template.md`
for the narrative and add the record to the register in the same PR.

### Live demonstration

Add an active exception whose approver equals its requester and run `npm test`.
The policy test names the problem. Remove it before resetting.

```json
{ "id": "EX-DEMO", "status": "active", "control": "CodeQL", "scope": "demo",
  "reason": "demo", "requester": "@you", "approver": "@you", "owner": "@you",
  "compensatingControls": [], "approved": "2026-12-09", "expires": "2027-06-01" }
```

## Sources

- [Reviewing audit logs for Copilot](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-for-enterprise/review-audit-logs)
- [About the enterprise audit log](https://docs.github.com/en/enterprise-cloud@latest/admin/monitoring-activity-in-your-enterprise/reviewing-audit-logs-for-your-enterprise/about-the-audit-log-for-your-enterprise)
- [Hooks reference](https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/hooks-reference)
