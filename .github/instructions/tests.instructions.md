---
applyTo: "test/**/*.js"
---

Use node:test and node:assert/strict. Avoid external services and fixed ports.
Test both valid behavior and invalid inputs that would otherwise be silently accepted.
For the rollback-plan feature, test production true/false/missing/wrong-type values and unchanged staging behavior.
Do not replace an assertion with a weaker assertion to achieve a passing run.
