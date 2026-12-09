# Live feature: production rollback readiness

## Problem

The service recommends human approval for production but does not ask whether a
rollback plan exists. A human reviewer needs explicit readiness evidence.

## Acceptance criteria

1. Accept an optional `rollbackPlanProvided` field.
2. For production, require the field to be a boolean. Missing or wrong-type values
   produce ValidationError and HTTP 400, not a successful assessment.
3. For production, return `readyForRelease: false` when the field is false and
   `readyForRelease: true` when it is true. Preserve risk, approval, reason, and check output.
4. Staging requests without the field keep working and return `readyForRelease: true`.
   If staging supplies the field, it must still be boolean; false does not block staging.
5. Add an accessible UI checkbox and submit a boolean; render the response using
   textContent, never innerHTML.
6. Add policy and HTTP regression cases for true, false, missing, string, and null.
   Existing tests must still pass; update existing production fixtures to explicitly
   provide the new required field and explain why.
7. Change only `src/`, `public/`, and `test/`. Do not edit required checks,
   agent permissions, workflow files, or governance policy to complete the feature.

## Definition of done

`npm run verify` passes, hosted checks pass, a human reviews the diff and
evidence, and release approval is separate from application readiness.
An app response of true never authorizes a merge or deployment.

## First failing test to type live

Add to the existing policy test file:

```js
test("production with no rollback plan is not release-ready", () => {
  const result = assessChange({
    ...baseline,
    environment: "production",
    rollbackPlanProvided: false
  });
  assert.equal(result.readyForRelease, false);
});
```

Run `npm test`. On the baseline it fails because `readyForRelease` is absent.
Say: "The test fails for the missing behavior, not because we disabled an existing gate."

## Suggested implementation prompt

> Implement docs/demo-change.md on this demo branch. Start with regression tests,
> preserve existing response fields, update production test fixtures explicitly,
> and run npm run verify. Do not edit .github/, scripts/, tools/, or governance
> documents. Summarize actual evidence and human decisions still required.

Do not pre-implement this feature on main. Keep the talk repeatable on fresh branches.
