const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const mic = require('./micChoice');

const input = (deviceId, groupId, label = deviceId) => ({
  kind: 'audioinput',
  deviceId,
  groupId,
  label,
});

beforeEach(() => {
  const kept = new Map();
  const target = new EventTarget();
  target.localStorage = {
    getItem: (k) => (kept.has(k) ? kept.get(k) : null),
    setItem: (k, v) => kept.set(k, v),
    removeItem: (k) => kept.delete(k),
  };
  global.window = target;
  global.CustomEvent = class extends Event {
    constructor(type, { detail } = {}) {
      super(type);
      Object.defineProperty(this, 'detail', { value: detail });
    }
  };
});
afterEach(() => {
  delete global.window;
});

test('a choice made in one place is kept and reaches the others', () => {
  const told = [];
  const stop = mic.onMicChosen((id) => told.push(id));
  mic.pickMic([input('mixer', 'b')], 'mixer');
  assert.equal(mic.readMicPref(), 'mixer');
  mic.pickMic([], '');
  assert.equal(mic.readMicPref(), '');
  stop();
  mic.pickMic([], 'laptop');
  assert.deepEqual(told, ['mixer', '']);
});

test('the picker lists real inputs and shows the chosen, the default, then the first', () => {
  const mics = mic.micsOf([
    input('default', 'b'),
    input('communications', 'a'),
    input('laptop', 'a'),
    input('mixer', 'b'),
    { kind: 'audiooutput', deviceId: 'speaker' },
  ]);
  assert.deepEqual(
    mics.list.map((d) => d.deviceId),
    ['laptop', 'mixer'],
  );
  assert.equal(mic.shownMicOf(mics, 'laptop').deviceId, 'laptop');
  assert.equal(mic.shownMicOf(mics, 'unplugged').deviceId, 'mixer');
  assert.equal(mic.shownMicOf({ ...mics, defaultGroup: null }, '').deviceId, 'laptop');
  assert.equal(mic.shownMicOf({ list: [], defaultGroup: null }, ''), null);
});

test('the system permission in our words', async () => {
  const read = (answer) => mic.readMicAccess({ invoke: async () => answer });
  assert.equal(await read('denied'), 'blocked');
  assert.equal(await read('restricted'), 'blocked');
  assert.equal(await read('granted'), 'allowed');
  assert.equal(await read('not-determined'), 'ask');
  assert.equal(await read('unknown'), '');
  assert.equal(await mic.readMicAccess(null), '');
});
