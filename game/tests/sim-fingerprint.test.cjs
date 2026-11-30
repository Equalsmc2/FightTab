// Presentation must not change gameplay: identical scripted inputs give the same authoritative
// simulation as the v1.4.2 baseline (value recorded from the untouched 1.4.2 build).
const test = require("node:test");
const assert = require("node:assert/strict");
const { fingerprint } = require("./sim-fingerprint.cjs");
const BASELINE_142 = "023bd656-023bd656-e338c774";
test("authoritative simulation is byte-for-byte unchanged from v1.4.2 under identical scripted inputs", () => {
  assert.equal(fingerprint(), BASELINE_142);
});
