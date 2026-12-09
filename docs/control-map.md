# Control and evidence map

This table describes the intended demonstration baseline, not a live attestation.
Verify settings before claiming enforcement.

| Risk | Owner | Guidance / committed artifact | Actual enforcement | Evidence / limitation |
|---|---|---|---|---|
| Ambiguous work | Product owner | Issue form, acceptance criteria | Human scope decision | Issue and approved plan; not an access gate |
| Unbounded tools | Platform owner | Planner/implementer/reviewer profiles | Selected profile tools plus runtime permissions | Inspect actual tools; shell access remains broad |
| Unsafe changes | Maintainer | Instructions, tests, skill | CI when required by active ruleset | Passing cases only; instructions can be ignored |
| Unauthorized merge | Repository admin | CODEOWNERS and PR template | Active main ruleset with required checks/review | Merge box/ruleset; files alone do not activate rules |
| Vulnerable code | Security owner | CodeQL workflow, review guidance | Required analysis check | Analysis evidence, not proof of absence of defects |
| Release without approval | Release owner | Rehearsal workflow | Environment required reviewer | Waiting state + actual approval; no real deployment |
| External tool access | Integration owner | Optional static MCP catalog | Server implementation, tool list, credentials/network in real systems | One local read-only tool; not live GitHub state |
| Agent visibility | Platform owner | Metadata hook | No complete enforcement here | Local editable log, no raw arguments; ephemeral in cloud |
| Release status shown on a dashboard | Service owner | Delivery dashboard status and freeze banner | Synthetic dashboard only | Informational; does not set GitHub approvals or release authority |
| Emergency bypass | Risk owner | Exception template | Separate approved, time-limited admin action | No bypass automation included |
| Incident recovery | Incident commander | Synthetic incident exercise | Human decision and real platform controls | No production incident or rollback is executed |

Do not promise that enterprise audit logs contain every prompt, local tool call,
or external connector event. Inventory each evidence source and retention period.
