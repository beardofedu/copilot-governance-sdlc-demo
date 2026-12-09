# Least privilege, secrets, and network controls

An agent acts with the permissions of the identity that runs it. Shrink those
permissions first; instructions do not.

## What this repository demonstrates

| Control | Where | How to show it |
|---|---|---|
| Read-only default `GITHUB_TOKEN` | Repository Actions settings | `npm run governance:report` (goal 9 findings) |
| Workflows cannot approve PRs | Repository Actions settings | Same report |
| Per-workflow `permissions` blocks | Every file in `.github/workflows/` | Open `codeql.yml`: only the analysis job gets `security-events: write`. `test/governance.test.js` fails if a workflow omits `permissions`. |
| Actions pinned to full commit SHAs | Every `uses:` line | The governance test fails on tag-pinned actions. The report also shows whether the repository *setting* enforces pinning. |
| No stored secrets | Repository and `production-demo` environment | The report prints secret **counts** only (currently 0), never names or values |
| Secret scanning and push protection | Repository security settings | Report findings; enabled on this public repository |
| Environment-scoped release | `production-demo` environment | Reviewer and `main`-only branch policy; a real deployment would put its credentials here, not in repository secrets |
| Agent tool scope | `.github/agents/*.agent.md` and inventory | Planner and reviewer have read/search only; implementer has `execute` and is marked high risk |

## Secrets management pattern for real releases

1. Prefer OpenID Connect from Actions to your cloud provider over long-lived keys.
2. Put any remaining deployment secret in the protected environment, so it is only
   available to jobs that passed the required reviewer.
3. Keep secrets out of agent context: do not paste them into prompts, issues, or
   instructions. Push protection blocks many known token formats at push time.
4. Rotate on exposure and record it as an incident, not an exception.

## Network controls

- Copilot cloud agent has a configurable firewall. It covers the agent's Bash processes
  and the built-in Playwright server, not every MCP server or setup-step process.
  It is not complete exfiltration prevention.
- Local agents (IDE, CLI) use the developer's network and permissions. Use device,
  proxy, and egress controls you already have.
- MCP servers are network endpoints with their own credentials. Inventory them, scope
  their tokens, and use the enterprise MCP allowlist where available.

## Presenter talk track

"Start with what the identity can do, not what the prompt says. This repository's token
is read-only, actions are pinned, no secret is stored, and the only credential a real
release would use belongs behind an environment reviewer. The report shows two gaps we
haven't closed: any action is allowed, and pinning is not enforced by setting. Those
are decisions for the repository owner."

## Sources

- [Secure use of GitHub Actions](https://docs.github.com/en/enterprise-cloud@latest/actions/reference/security/secure-use)
- [Using secrets in GitHub Actions](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
- [OpenID Connect](https://docs.github.com/en/enterprise-cloud@latest/actions/concepts/security/openid-connect)
- [About push protection](https://docs.github.com/en/enterprise-cloud@latest/code-security/secret-scanning/introduction/about-push-protection)
- [Managing GitHub Actions settings for a repository](https://docs.github.com/en/enterprise-cloud@latest/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
- [Customize the cloud agent firewall](https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/customize-copilot/customize-the-firewall)
