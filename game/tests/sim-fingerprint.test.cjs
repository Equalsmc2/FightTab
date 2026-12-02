const test=require('node:test'),assert=require('node:assert/strict');
const {fingerprint,manualFingerprint}=require('./sim-fingerprint.cjs');
test('manual collision fallback preserves reviewed legacy simulation',()=>assert.equal(manualFingerprint(),'db6a3c92-d543308a-425c9621'));
test('bound hitbox release has stable deterministic simulation fingerprint',()=>assert.equal(fingerprint(),'44269cd6-2314a415-ddcb3b3b'));
