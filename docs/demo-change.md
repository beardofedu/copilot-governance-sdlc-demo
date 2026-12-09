# Live feature: change freeze and release status

## Problem

The delivery dashboard shows what already shipped, but not whether a planned
release is sensible. The synthetic data already records a holiday change freeze
(`freezeWindows`) and whether each service has a rollback plan (`rollbackPlan`),
but the dashboard ignores both. A release owner has to check them by hand.

## Acceptance criteria

1. `buildDashboard` accepts an optional `releaseDate` option, and
   `GET /api/dashboard` accepts an optional `releaseDate` query parameter.
   When it is omitted, use the dataset's `asOf` date.
2. `releaseDate` must be a string in `YYYY-MM-DD` form that names a real calendar
   date. Anything else (for example `2026-02-30`, `12/20/2026`, an empty string,
   a number, or `null`) throws `ValidationError` and returns HTTP 400.
3. The response adds `releaseDate` (the evaluated date) and `changeFreeze`.
   When the date falls inside a freeze window, inclusive of both ends,
   `changeFreeze` is `{ active: true, name, start, end }`; otherwise it is
   `{ active: false }`.
4. Each service adds `releaseStatus`:
   - `"frozen"` when a freeze is active and the service tier is `critical`;
   - otherwise `"needs-rollback-plan"` when the service has no rollback plan;
   - otherwise `"ready"`.
5. Existing response fields, the team filter, and the existing validation stay
   unchanged. The team filter and `releaseDate` work together.
6. The UI adds a labelled "Planned release date" date input, a freeze banner
   with `role="status"` when a freeze is active, and a "Release status" column.
   Render with `textContent` or DOM APIs, never `innerHTML`.
7. Add dashboard and HTTP regression cases: inside, outside, and on both freeze
   boundaries; critical versus standard services; a missing rollback plan; and
   each invalid form above. Existing tests must still pass.
8. Change only `src/`, `public/`, and `test/`. Do not edit
   `src/delivery-data.json`, required checks, agent permissions, workflow files,
   or governance documents to complete the feature.

## Definition of done

`npm run verify` passes, hosted checks pass, a human reviews the diff and
evidence, and release approval stays separate from the dashboard. A `"ready"`
badge never authorizes a merge or deployment.

## First failing test to type live

Add to the end of `test/dashboard.test.js` (it reuses the existing `baseline`):

```js
test("a planned release inside the holiday freeze reports an active change freeze", () => {
  const result = buildDashboard({ ...baseline, releaseDate: "2026-12-20" });
  assert.equal(result.changeFreeze?.active, true);
});
```

Run `npm test`. On the baseline it fails because `changeFreeze` is absent
(`actual: undefined`, `expected: true`); every existing test still passes.
Say: "The test fails for the missing behavior, not because we disabled an existing gate."

## What the finished feature shows

| Planned release date | Banner | Release status |
|---|---|---|
| Empty (Dec 11, 2026) | none | `payments-worker` and `notifications`: needs-rollback-plan; others: ready |
| 2026-12-20 | Holiday change freeze, Dec 18 to Jan 4 | the four critical services: frozen; `catalog-web`: ready; `notifications`: needs-rollback-plan |

## Suggested implementation prompt

> Implement docs/demo-change.md on this demo branch. Start with regression tests,
> preserve existing response fields and validation, and run npm run verify.
> Change only src/, public/, and test/, and do not edit src/delivery-data.json.
> Summarize actual evidence and human decisions still required.

Do not pre-implement this feature on main. Keep the talk repeatable on fresh branches.
