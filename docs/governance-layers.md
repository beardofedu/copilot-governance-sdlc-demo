# Governance layers, Copilot policies, models, and agent access

Reviewed December 9, 2026 against GitHub Enterprise Cloud documentation.
Policy names and placement change; confirm them in your tenant before presenting.

## Four layers, one change path

| Layer | Who decides | Typical decisions | Where this repository shows it |
|---|---|---|---|
| Enterprise | Enterprise owners, security, legal | Which Copilot features, agents, and models are allowed; MCP allowlist; audit and data expectations; budget owners | Not configurable from a personal-account repository. Walk through the settings below. |
| Organization | Organization owners | Policies left to organizations ("let organizations decide"), model availability, cloud agent enablement per repository, shared rulesets, Actions policy | Not configurable here. `governance/rulesets/*.json` are importable at organization level too. |
| Repository | Repository admins and code owners | Rulesets, CODEOWNERS, required checks, environments, workflow permissions, agent profiles, instructions, skills, hooks, MCP configuration | Everything in `.github/`, `governance/`, and the live `Governed main` ruleset |
| Team | Maintainers and reviewers | Review habits, threat modelling, prompt and tool hygiene, evidence in PRs, escalation | PR template, issue form, `docs/evidence-template.md`, runbook talking points |

Rule of thumb: the closer a decision is to an irreversible action (merge, deploy,
secret access), the more it belongs in an enforced setting rather than guidance.

## Copilot policies, models, and agent access

What the official documentation says (see sources below):

- Copilot policies live on the enterprise **AI controls** tab or in organization
  settings. They control which Copilot features, agents, and models users can access.
- Enterprise owners set most policies first: enabled, disabled, or **let organizations decide**.
- Policies generally apply to users with a Copilot Business or Enterprise seat from that
  enterprise or organization. If a user gets seats from several organizations in one
  enterprise and they disagree, the **least restrictive** setting usually applies.
  Across different enterprises, the most restrictive usually applies.
- A few policies apply to everyone, for example blocking Copilot cloud agent in the
  enterprise's repositories.
- Owners can enable or disable individual models for members. Image generation is a model
  in the same policy. Bring-your-own-key models are a separate configuration.
- MCP: the generally available, recommended way to restrict which MCP servers developers
  can use is an allowlist in the enterprise's `managed-settings.json`. A registry-based
  restriction exists as a public preview.

### Walkthrough (5 minutes, no changes)

1. Open the enterprise or organization Copilot policy page. Name the owner of each
   decision: who can enable cloud agent, who picks models, who approves MCP servers.
2. Show one policy set to "let organizations decide" and explain the least-restrictive rule.
3. Open model availability. Point out that the list changes; teach the decision
   (who approves a new model, against which data and cost criteria), not today's menu.
4. Show where cloud agent is enabled per repository, then open this repo's agent picker
   and tool list to show what the client actually offers.
5. Close: none of these settings replaces rulesets and environments. Policies decide
   who can start agent work; repository controls decide what can merge and deploy.

### Verify instead of assuming

- In the Copilot client, inspect the agent picker and actual tool list. File presence is not proof of loading.
- For organization-owned repositories, an owner can export policy state for the evidence pack.
- Record the review date and approver for each policy decision, like any other control.

## Sources

- [Copilot policies for enterprises and organizations](https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/policies)
- [Manage enterprise policies](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-for-enterprise/manage-enterprise-policies)
- [Manage organization policies](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-for-organization/manage-policies)
- [Configure access to AI models](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/use-ai-models/configure-access-to-ai-models)
- [Manage Copilot cloud agent for the enterprise](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-for-enterprise/manage-agents/manage-copilot-in-the-cloud)
- [Configure an enterprise MCP allowlist](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-mcp-usage/configure-enterprise-allowlist)
