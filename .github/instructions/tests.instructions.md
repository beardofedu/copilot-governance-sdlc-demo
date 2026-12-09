---
applyTo: "test/**/*.js"
---

Use node:test and node:assert/strict. Avoid external services and fixed ports.
Test both valid behavior and invalid inputs that would otherwise be silently accepted.
For the change-freeze feature, test dates inside, outside, and on both freeze boundaries, critical versus standard services, invalid dates, and unchanged team filtering.
Do not replace an assertion with a weaker assertion to achieve a passing run.
