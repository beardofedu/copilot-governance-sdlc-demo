---
name: release-evidence
description: Assemble a governed release handoff after implementing or reviewing a change in this lab.
---

1. Read docs/evidence-template.md and the issue acceptance criteria.
2. Inspect the actual changed files and identify any protected paths.
3. If permitted, run npm run verify. Otherwise request the human's output and mark it as supplied evidence.
4. Record revision, behavior changed, positive and negative cases, command outcome,
   unresolved risks, reviewer, and release approver.
5. Link workflow runs only if they exist. Never invent a run URL or an approval.
6. Distinguish local evidence from hosted CI and active GitHub controls.

Do not merge or deploy. Do not copy prompts, secrets, or raw tool inputs into evidence.
No tools are pre-approved by this skill.
