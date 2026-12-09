# Ownership and approval for agent configuration

Agent profiles, instructions, skills, hooks, and MCP servers change what an agent
does. Treat them like code with an owner, a reviewer, and a review date.

## How this repository enforces it

| Layer | Mechanism | What it guarantees |
|---|---|---|
| Inventory | `governance/agent-inventory.json` lists every customization with owner, tools, data access, network, credentials, risk, and review interval | `npm test` fails if a customization file is added without an entry, an entry points at a missing file, the owner is not a CODEOWNER of the path, or the review interval exceeds policy for its risk |
| Routing | `.github/CODEOWNERS` names explicit owners for `/.github/`, `/governance/`, `/scripts/`, `/tools/`, and the policy test itself | Changes request the right reviewer |
| Gate | The `Governed main` ruleset requires a PR, code-owner review, and the `verify` check | A change cannot merge without the owner's approval and a passing inventory check, unless someone on the ruleset's bypass list overrides it |
| Evidence | PR timeline and the approval record | Who proposed, who approved, which checks ran |

Run `npm run governance:report` to see whether the ruleset has bypass actors.
A standing bypass weakens every row above.

## Approval flow for a new agent, skill, hook, or MCP server

1. Requester opens an issue describing purpose, tools, data, network, and credentials.
2. Owner (named in CODEOWNERS for the path) agrees to own it and sets a risk level.
3. PR adds the file **and** its inventory entry. CI checks both.
4. A code owner other than the author approves. For MCP servers and `execute` tools,
   also get the integration or security owner.
5. Organization or enterprise level: if the MCP server or model must be allowed by
   policy (for example the enterprise MCP allowlist), the policy owner approves that separately.
6. Review on the interval in the inventory; retire by removing the file and entry in one PR.

## Live demonstration

```bash
printf -- '---\nname: Docs writer\ntools: ["read","edit"]\n---\nWrite docs.\n' \
  > .github/agents/docs-writer.agent.md
npm test     # fails: docs-writer.agent.md is not in governance/agent-inventory.json
rm .github/agents/docs-writer.agent.md
```

Then show the inventory entry for `governed-implementer` (high risk, 90-day review)
and the CODEOWNERS line that routes `.github/` to its owner.

## Limits

- The test checks presence and shape, not judgement. A human still decides whether
  the tools and data access are appropriate.
- CODEOWNERS routes reviews; only an active ruleset makes that review required.
- Client-side or user-level customizations outside the repository are not covered.
  Use organization and enterprise policies for those.
