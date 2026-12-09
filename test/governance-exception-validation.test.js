import { test } from "node:test";
import assert from "node:assert/strict";
import { exceptionFindings } from "../src/governance.js";

const now = new Date("2026-12-10T00:00:00Z");
const validException = (overrides = {}) => ({
  id: "EX-TEST",
  status: "active",
  owner: "@security",
  requester: "@developer",
  approver: "@security",
  compensatingControls: ["Additional review"],
  approved: "2026-12-09",
  expires: "2027-01-10",
  ...overrides
});
const registerWith = (entry) => ({
  policy: { maxDurationDays: 90, statuses: ["active"] },
  exceptions: [entry]
});

test("active exceptions reject self-approval across identity casing and mention syntax", () => {
  const result = exceptionFindings(registerWith(validException({
    requester: "@Developer",
    approver: " developer "
  })), now);

  assert.deepEqual(result.problems, [
    { id: "EX-TEST", problem: "requester approved their own exception" }
  ]);
});

test("active exceptions require requester, approver, and owner identities", () => {
  const result = exceptionFindings(registerWith(validException({
    owner: 42,
    requester: " ",
    approver: { login: "security" }
  })), now);

  assert.deepEqual(result.problems, [
    { id: "EX-TEST", problem: "no owner" },
    { id: "EX-TEST", problem: "no requester" },
    { id: "EX-TEST", problem: "no approver" }
  ]);
});

test("active exceptions reject impossible approval and expiry dates", () => {
  for (const dates of [
    { approved: "2027-02-30", expires: "2027-03-10" },
    { approved: "2027-02-01", expires: "2027-02-30" }
  ]) {
    const result = exceptionFindings(registerWith(validException(dates)), now);
    assert.deepEqual(result.problems, [
      { id: "EX-TEST", problem: "approved and expires must be YYYY-MM-DD dates" }
    ]);
  }
});

test("active exceptions accept real calendar dates", () => {
  const result = exceptionFindings(registerWith(validException({
    approved: "2028-02-29",
    expires: "2028-03-01"
  })), now);

  assert.deepEqual(result.problems, []);
});
