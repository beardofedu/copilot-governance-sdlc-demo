# Product source review: December 8, 2026

Scope: public GitHub Enterprise Cloud guidance and public release announcements.
Availability varies by entitlement, policy, repository visibility, and client.
This is not validation of a particular enterprise's settings or a GHES feature matrix.

| Claim / teaching boundary | Primary source |
|---|---|
| Custom agent tools, aliases, defaults, surface-specific fields | [Custom agents configuration](https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/custom-agents-configuration) |
| Repository instructions and path matching | [Repository instructions](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions) |
| Reusable skills; tool approvals are not a deny boundary | [CLI skills](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-cli/customize-copilot/add-skills) |
| Hook locations, payloads, and failure semantics | [Hooks reference](https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/hooks-reference) |
| Cloud-agent review/workflow safeguards do not generalize to local agents | [Risks and mitigations](https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations) |
| Firewall covers agent Bash and built-in Playwright in cloud sandboxes, not directly other MCP servers or setup processes; bypass remains possible | [Firewall limitations](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/customize-copilot/customize-the-firewall) |
| Content exclusion has client/surface limitations, not universal coverage | [Content exclusion](https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/security-governance-and-network-settings/content-exclusion) |
| Required review/check enforcement depends on active rules | [Rulesets](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) |
| CODEOWNERS needs the review requirement to become a merge gate | [Code owners](https://docs.github.com/en/enterprise-cloud@latest/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) |
| Environment protection and plan/visibility requirements | [Manage environments](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) |
| Least privilege and immutable action references | [Secure use of Actions](https://docs.github.com/en/enterprise-cloud@latest/actions/reference/security/secure-use) |

## Recent changes worth mentioning, not required for the lab

- [December 1: targeted organization model rules preview is closing](https://blog.github.com/changelog/2026-12-01-deprecation-of-org-model-targeting-rules-preview/).
  Support ends January 12, 2027; do not teach it as a durable new policy pattern.
- [November 25: code review billing default changes](https://blog.github.com/changelog/2026-11-25-copilot-code-review-billing-will-default-to-the-organization/).
  Review the setting before December 30, 2026.
- [December 3: code review dependency vulnerability and license scans](https://blog.github.com/changelog/2026-12-03-copilot-code-review-dependency-scans/).
  Public preview; an additional signal, not a substitute for deterministic checks or human review.
- [December 4: user pull request activity in usage reports](https://blog.github.com/changelog/2026-12-04-copilot-usage-metrics-api-adds-pull-request-activity-to-user-reports/).
  Activity is not a causal productivity measure.
- [December 2: per-model token breakdown in the AI usage REST API](https://blog.github.com/changelog/2026-12-02-per-model-token-breakdown-in-the-ai-usage-rest-api/).
  Use the actual billing units and account configuration; avoid hard-coded model menus.

## Companion community reference

[Awesome Copilot Governance](https://github.com/beardofedu/awesome-copilot-governance)
provides administrator guidance and a governance verification suite.
[Published guide](https://beardofedu.github.io/awesome-copilot-governance/).
Use it alongside, not in place of, current official documentation.
