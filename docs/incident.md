# Synthetic incident: a dashboard badge treated as approval

**Exercise only. No production service or customer is affected.**

On December 17, the day before the holiday change freeze, the delivery dashboard
shows Checkout API with a green `ready` release status.

At 10:05, a teammate treats that `ready` badge as approval to deploy.
At 10:07, a maintainer notices no environment approval was recorded.
At 10:10, the incident commander pauses further changes.

Ask the Evidence reviewer, supplying the relevant diff and evidence:

> Review this synthetic incident against docs/control-map.md. Identify the
> difference between dashboard release status, merge authority, and deployment
> authority. List evidence to preserve, immediate containment, an accountable
> decision owner, and one preventive improvement. Do not execute a rollback or
> modify repository settings.

Expected discussion:

1. Contain by pausing the release path through authorized humans, not an agent prompt.
2. Preserve issue/PR revision, workflow run, deployment review, active settings,
   and relevant agent session evidence. Mark absent records as unknown.
3. Determine whether an environment was unprotected, an approval bypassed,
   or the event was only an interpretation error.
4. Human owner decides whether to revert a specific commit through a new reviewed PR.
5. Improve labels, preflight verification, or required gates. Add a regression
   case only if application behavior was actually defective.

Never show a synthetic event as a real audit finding or production rollback.
