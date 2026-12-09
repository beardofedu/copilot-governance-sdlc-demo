# Costs, agent inventories, and governance metrics

Measure the system, not individuals. Every metric needs an owner, a source, and a
decision it informs.

## Metrics demonstrated here

| Metric | Owner | Source in this repo | Decision it informs |
|---|---|---|---|
| Inventory coverage (customizations with an entry and a CODEOWNER owner) | Platform owner | `governance/agent-inventory.json`, `npm test`, `/governance` | Block unowned agent configuration |
| Overdue configuration reviews | Platform owner | Inventory `lastReviewed` + `reviewIntervalDays` | Schedule or retire stale agents |
| Active, expiring, and invalid exceptions | Risk owner | `governance/exceptions.json` | Renew, close, or escalate |
| Required-check and ruleset coverage | Repository admin | `npm run governance:report` | Close enforcement gaps |
| Standing bypass actors | Repository admin | Report | Remove or time-box bypass |
| Agent PR share and growth | Engineering lead | `/governance` (synthetic) | Reviewer capacity, merge queue need |
| Agent PRs merged with independent approval | Engineering lead | `/governance` (synthetic) | Separation of duties holds at scale |
| Median hours to human review | Engineering lead | `/governance` (synthetic) | Review load is becoming a bottleneck |
| Usage against budget per team | Budget owner per team | `/governance` (synthetic) | Adjust budget or usage policy |

The synthetic data deliberately shows agent PRs rising from 6 to 34 a week while
review time triples and independent approval drops to 83%. That is the "scale" story
for goal 1: the same controls must keep working when volume changes.

## Real data sources (organization or enterprise)

- Copilot usage and adoption dashboards and the usage metrics API.
- The AI usage REST API, including the per-model token breakdown announced December 2, 2026.
- Billing settings: use your account's actual billing units. Do not teach fixed prices or a
  fixed model list.
- The audit log for policy changes and agent activity on GitHub.com.

## Guardrails for metrics

- Activity is not productivity. PR counts do not establish quality or causation.
- Do not rank individuals by agent usage.
- Keep synthetic and real numbers visibly separate (the `/governance` page labels every panel).

## Sources

- [Copilot usage metrics](https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/copilot-metrics)
- [View usage and adoption](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/view-usage-and-adoption)
- [Per-model token breakdown in the AI usage REST API](https://blog.github.com/changelog/2026-12-02-per-model-token-breakdown-in-the-ai-usage-rest-api/)
