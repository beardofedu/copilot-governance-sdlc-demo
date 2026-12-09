# Merge queues for agent-scale pull request volume

## Why it matters with agents

Agents raise pull request volume. When many PRs pass checks against an old base,
merging them in sequence can break `main` even though each one was green.
"Require branches to be up to date" prevents that, but forces every author (or agent)
to rebase and re-run checks after each merge. A merge queue does that work: it tests
each queued PR combined with the latest base and the PRs ahead of it, then merges.

## Facts to state precisely

- Available in public repositories owned by an organization, and in private repositories
  owned by organizations using GitHub Enterprise Cloud. **Not** available for repositories
  owned by a personal account, which includes this demo repository.
- Required checks must also run on the `merge_group` event. If they do not, the queue
  waits for checks that never report and the merge fails.
- A merge queue does not replace required review. PRs still need approval before they
  can be queued.
- Third-party CI must build branches with the `gh-readonly-queue/<base>` prefix.

## What this repository already does

- `ci.yml` (check `verify`) and `codeql.yml` (check `CodeQL`) trigger on `merge_group`.
- `test/governance.test.js` fails if any workflow that reports a required check
  (taken from `governance/rulesets/governed-main.json`) lacks a `merge_group` trigger.
- `governance/rulesets/governed-main-merge-queue.json` is the same ruleset with a
  `merge_queue` rule: squash merges, `ALLGREEN` grouping, up to 5 PRs per group,
  30-minute check timeout.

## Walkthrough (personal-account repository)

1. Open `ci.yml` and point at `merge_group:` under `on:`.
2. Run `npm run governance:report`; the merge queue finding says it is unavailable
   for this repository and names the template.
3. Open the template and read the `merge_queue` parameters aloud.
4. Explain grouping: `ALLGREEN` requires every PR's merge commit to pass;
   `HEADGREEN` only the commit at the head of the group.

## Live demonstration (organization-owned copy)

1. Settings > Rules > Rulesets > Import a ruleset, choose
   `governance/rulesets/governed-main-merge-queue.json`, review every rule, then set it active.
2. Approve a PR, then choose **Merge when ready**. Show the queue and the
   `merge_group` runs in Actions.
3. Queue a second PR that conflicts semantically (for example, changes a shared
   assertion) and show the queue removing it when its group fails.

## Sources

- [Managing a merge queue](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)
- [merge_group event](https://docs.github.com/en/enterprise-cloud@latest/actions/reference/workflows-and-actions/events-that-trigger-workflows#merge_group)
- [Available rules for rulesets](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
