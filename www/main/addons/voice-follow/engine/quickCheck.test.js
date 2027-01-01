const assert = require('node:assert/strict');
const { test } = require('node:test');
const { quickCheck } = require('./quickCheck');

const mac = { platform: 'darwin', arch: 'arm64' };

test('enough memory on a supported processor is fine', () => {
  assert.deepEqual(quickCheck({ ...mac, ramGb: 16 }), { ok: true, why: null, ramGb: 16 });
  // An 8 GB PC reports a little less than 8.
  assert.equal(quickCheck({ platform: 'win32', arch: 'x64', ramGb: 7.3 }).ok, true);
});

test('too little memory is named', () => {
  assert.deepEqual(quickCheck({ ...mac, ramGb: 5.94 }), { ok: false, why: 'memory', ramGb: 5.9 });
});

test('a processor the speech engine has no build for is named first', () => {
  assert.equal(quickCheck({ platform: 'darwin', arch: 'x64', ramGb: 4 }).why, 'processor');
  assert.equal(quickCheck({ platform: 'win32', arch: 'ia32', ramGb: 16 }).why, 'processor');
});

test('by default it looks at this computer', () => {
  assert.equal(typeof quickCheck().ok, 'boolean');
  assert.ok(quickCheck().ramGb > 0);
});
