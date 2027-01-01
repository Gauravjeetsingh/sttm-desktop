const test = require('node:test');
const assert = require('node:assert/strict');
const {
  SETUP_KEY,
  WELCOMED_KEY,
  readSetup,
  writeSetup,
  readWelcomed,
  endSetup,
  setupStep,
  stepsFor,
  afterDetails,
} = require('./setup');

const memory = (initial = {}) => {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
};
const broken = new Proxy({}, { get: () => () => assert.fail() });
const step = (given) =>
  setupStep({ access: 'open', filled: false, kept: '', welcomed: false, ...given });

test('a new computer: welcome, details, device, review, then no setup', () => {
  assert.equal(step({ access: 'details' }), 'welcome');
  assert.equal(step({ access: 'details', kept: 'details' }), 'details');
  const kept = afterDetails(false);
  // Kept before the details are saved: the form stays until access opens.
  assert.equal(step({ access: 'details', kept }), 'details');
  assert.equal(step({ filled: true, kept }), 'device');
  assert.equal(step({ filled: true, kept: 'review' }), 'review');
  assert.equal(step({ filled: true, welcomed: true }), '');
});

test('details given in an earlier version: no setup and no welcome', () => {
  assert.equal(step({ filled: true }), '');
  assert.equal(step({ filled: true, welcomed: true }), '');
  assert.equal(step({ access: 'pending', filled: true }), '');
});

test('on request: no setup while approval is awaited, the device step once approved', () => {
  const kept = afterDetails(true);
  assert.equal(step({ access: 'pending', filled: true, kept }), '');
  assert.equal(step({ filled: true, kept }), 'device');
});

test('only sign-in: welcome, device and review after signing in', () => {
  assert.equal(step({ access: 'signIn' }), '');
  assert.equal(step({ access: 'waitlist' }), '');
  assert.equal(step({ access: 'off', kept: 'device' }), '');
  assert.equal(step({}), 'welcome');
  assert.equal(step({ kept: 'device' }), 'device');
  assert.equal(step({ welcomed: true }), '');
  assert.deepEqual(stepsFor({ access: 'open', filled: false }), ['device', 'review']);
});

test('the details can be seen again from the device step', () => {
  assert.equal(step({ filled: true, kept: 'details' }), 'details');
  assert.equal(step({ filled: true, kept: 'welcome' }), 'welcome');
  assert.equal(step({ kept: 'details' }), 'device'); // this place stopped asking for them
  assert.deepEqual(stepsFor({ access: 'details', filled: false }), ['details', 'device', 'review']);
  assert.deepEqual(stepsFor({ access: 'open', filled: true }), ['details', 'device', 'review']);
});

test('the step is kept until the end, and the end is remembered', () => {
  const storage = memory();
  assert.equal(readSetup(storage), '');
  writeSetup('review', storage);
  assert.equal(readSetup(storage), 'review');
  assert.equal(readWelcomed(storage), false);
  endSetup(storage);
  assert.deepEqual(storage.data, { [WELCOMED_KEY]: '1' });
  assert.equal(readWelcomed(storage), true);
  assert.equal(readSetup(memory({ [SETUP_KEY]: 'nonsense' })), '');
});

test('without storage nothing breaks', () => {
  assert.equal(readSetup(broken), '');
  assert.equal(readWelcomed(broken), false);
  writeSetup('device', broken);
  endSetup(broken);
  assert.equal(readSetup(null), '');
  writeSetup('device', null);
});
