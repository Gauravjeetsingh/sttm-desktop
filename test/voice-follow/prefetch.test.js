// The voice models fetched ahead of the first Start, during the setup (engine/prefetch.js), through the real
// engine/index.js. A small server on this computer stands in for the internet, and nothing is loaded.
const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const ENGINE = path.resolve(__dirname, '../../www/main/addons/voice-follow/engine');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const big = crypto.randomBytes(3000000);
const small = crypto.randomBytes(1000000);
const light = crypto.randomBytes(200000);
const CONTENT = { '/model.onnx': big, '/sound.onnx': small, '/light.onnx': light };
const sourceOf = (name) => ({
  file: name,
  url: `https://models.test/${name}`,
  bytes: CONTENT[`/${name}`].length,
  sha256: sha(CONTENT[`/${name}`]),
});

const send = (req, res) => {
  const from = Number((/bytes=(\d+)-/.exec(req.headers.range || '') || [])[1] || 0);
  const all = CONTENT[req.url];
  res.writeHead(from ? 206 : 200, { 'content-length': all.length - from });
  res.end(all.subarray(from));
};
const until = async (is) => {
  for (let k = 0; k < 500 && !is(); k += 1) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((ok) => {
      setTimeout(ok, 5);
    });
  }
  assert.ok(is());
};

// serve(req, res): what the server answers. The engine is loaded afresh, with its waits between tries gone.
async function fixture(t, serve = send, active = null) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-prefetch-test-'));
  const asked = [];
  const server = http.createServer((req, res) => {
    asked.push({ url: req.url, range: req.headers.range });
    serve(req, res);
  });
  await new Promise((ok) => {
    server.listen(0, '127.0.0.1', ok);
  });
  const { port } = server.address();
  const models = {
    full: active || { name: 'full', onnx: null, download: sourceOf('model.onnx') },
    stream: { name: 'stream', onnx: null, download: sourceOf('light.onnx') },
  };
  const loads = [];
  const infer = { model: models.full, stream: null };
  const fakes = {
    electron: { app: { getPath: () => root } },
    https: {
      ...https,
      get: (url, options, done) =>
        http.get({ ...options, host: '127.0.0.1', port, path: new URL(url).pathname }, done),
    },
    './model-files': { classifier: sourceOf('sound.onnx') },
    './speech-model': { active: () => models.full, stream: () => models.stream },
    './model-choice': {
      known: () => null,
      pinned: () => 'full',
      saved: () => null,
      use: () => {},
      current: () => models.full,
    },
    './sentencepiece': { SP: { load: () => ({}) } },
    './pace': { selfTest: async () => {} },
  };
  const ours = (id) => id.startsWith(ENGINE);
  const forget = () => {
    Object.keys(require.cache)
      .filter(ours)
      .forEach((id) => delete require.cache[id]);
  };
  forget();
  const load = Module._load;
  const wait = global.setTimeout;
  Module._load = function loadForTest(request, parent, ...rest) {
    if (parent && ours(parent.filename) && fakes[request]) return fakes[request];
    return load.call(this, request, parent, ...rest);
  };
  const engine = require(path.join(ENGINE, 'index.js'));
  require(path.join(ENGINE, 'infer.js')).Infer.create = async (file) => {
    loads.push(file);
    return infer;
  };
  global.setTimeout = (fn, ms, ...args) => wait(fn, ms >= 1000 ? 1 : ms, ...args);
  t.after(() => {
    Module._load = load;
    global.setTimeout = wait;
    forget();
    server.closeAllConnections();
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  const dir = path.join(root, 'voice-follow');
  const dest = (name) => path.join(dir, 'models', `${sourceOf(name).sha256.slice(0, 12)}-${name}`);
  const count = (name) => asked.filter((a) => a.url === `/${name}`).length;
  const sound = path.join(dir, 'sound.onnx');
  return { engine, asked, loads, count, dest, sound, net: fakes.https };
}

test('one progress for what Start waits for, then the rest quietly, and nothing is loaded', async (t) => {
  const f = await fixture(t);
  const seen = [];
  f.engine.onPrefetch((s) => seen.push(s));
  assert.equal(f.engine.prefetchState().status, 'idle');
  await f.engine.prefetch();
  const running = seen.filter((s) => s.status === 'downloading');
  assert.ok(running.length > 1);
  assert.ok(running.every((s, k) => !k || s.percent >= running[k - 1].percent));
  assert.equal(running[running.length - 1].totalMb, 4); // the model and the classifier, not the other model
  assert.deepEqual(
    [f.engine.prefetchState().status, f.engine.prefetchState().percent],
    ['done', 100],
  );
  assert.deepEqual(fs.readFileSync(f.dest('model.onnx')), big);
  assert.deepEqual(fs.readFileSync(f.sound), small);
  await until(() => fs.existsSync(f.dest('light.onnx')));
  assert.equal(f.asked.length, 3);
  assert.deepEqual(f.loads, []);
});

test('called again meanwhile or afterwards it downloads nothing twice', async (t) => {
  const f = await fixture(t);
  await Promise.all([f.engine.prefetch(), f.engine.prefetch()]);
  await until(() => fs.existsSync(f.dest('light.onnx')));
  await f.engine.prefetch();
  assert.equal(f.asked.length, 3);
  assert.equal(f.engine.prefetchState().status, 'done');
});

test('files that are here already: done at once, with nothing to show', async (t) => {
  const f = await fixture(t);
  fs.mkdirSync(path.dirname(f.dest('model.onnx')), { recursive: true });
  fs.writeFileSync(f.dest('model.onnx'), big);
  fs.writeFileSync(f.dest('light.onnx'), light);
  fs.writeFileSync(f.sound, small);
  await f.engine.prefetch();
  assert.equal(f.asked.length, 0);
  assert.equal(f.engine.prefetchState().status, 'done');
  assert.equal(f.engine.prefetchState().fetched, false);
});

test('a Start halfway waits for the same files and shows how far the model is', async (t) => {
  const held = [];
  const f = await fixture(t, (req, res) => {
    if (req.url !== '/model.onnx') {
      send(req, res);
      return;
    }
    res.writeHead(200, { 'content-length': big.length });
    res.write(big.subarray(0, 1500000));
    held.push(() => res.end(big.subarray(1500000)));
  });
  const ahead = f.engine.prefetch();
  await until(() => f.engine.prefetchState().percent === 62); // half the model and the classifier
  const shown = [];
  f.engine.onDownload((p) => shown.push(p && p.percent));
  const started = f.engine.ready();
  await until(() => shown.length > 0);
  assert.equal(shown[0], 50); // where the model is, not from the beginning
  held[0]();
  await Promise.all([ahead, started]);
  assert.equal(shown[shown.length - 1], null);
  assert.equal(f.count('model.onnx'), 1);
  assert.equal(f.count('sound.onnx'), 1);
  assert.deepEqual(f.loads, [f.dest('model.onnx')]);
  assert.equal(f.engine.prefetchState().status, 'done');
});

test('a partly downloaded model goes on from there, in the progress too', async (t) => {
  const f = await fixture(t);
  fs.mkdirSync(path.dirname(f.dest('model.onnx')), { recursive: true });
  fs.writeFileSync(`${f.dest('model.onnx')}.part`, big.subarray(0, 2000000));
  const seen = [];
  f.engine.onPrefetch((s) => seen.push(s));
  await f.engine.prefetch();
  assert.ok(seen.find((s) => s.percent > 0).percent >= 50);
  assert.equal(f.asked.find((a) => a.url === '/model.onnx').range, 'bytes=2000000-');
  assert.deepEqual(fs.readFileSync(f.dest('model.onnx')), big);
});

test('no internet: failed with the reason, and the next call tries again', async (t) => {
  let online = false;
  const f = await fixture(t, (req, res) => (online ? send(req, res) : res.destroy()));
  await f.engine.prefetch();
  const failed = f.engine.prefetchState();
  assert.equal(failed.status, 'failed');
  assert.equal(failed.reason, 'offline');
  assert.match(failed.message, /Check the internet connection/);
  online = true;
  const again = f.engine.prefetch();
  assert.equal(f.engine.prefetchState().status, 'downloading');
  await again;
  assert.equal(f.engine.prefetchState().status, 'done');
  assert.equal(f.engine.prefetchState().reason, undefined);
});

test('a refusal says so', async (t) => {
  const f = await fixture(t, (req, res) => res.writeHead(403).end());
  await f.engine.prefetch();
  assert.equal(f.engine.prefetchState().reason, 'refused');
});

test('a classifier that cannot be had does not fail it: Start goes without', async (t) => {
  const f = await fixture(t, (req, res) =>
    req.url === '/sound.onnx' ? res.writeHead(404).end() : send(req, res),
  );
  await f.engine.prefetch();
  assert.equal(f.engine.prefetchState().status, 'done');
  assert.equal(f.engine.prefetchState().totalMb, 3);
});

test('an install without the speech model says so', async (t) => {
  const f = await fixture(t, send, { name: 'full', onnx: null, missing: 'no speech model here' });
  await f.engine.prefetch();
  const { status, reason, message } = f.engine.prefetchState();
  assert.deepEqual([status, reason], ['failed', 'install']);
  assert.match(message, /no speech model here\. Please install SikhiToTheMax again/);
});

test('without it, Start downloads and loads as before', async (t) => {
  const f = await fixture(t);
  await f.engine.ready();
  assert.equal(f.engine.prefetchState().status, 'idle');
  assert.equal(f.count('model.onnx'), 1);
  assert.equal(f.count('sound.onnx'), 1);
  assert.deepEqual(f.loads, [f.dest('model.onnx')]);
  await until(() => fs.existsSync(f.dest('light.onnx')));
});

test("an error with a reason that is not ours (another site's certificate) counts as no internet", async (t) => {
  const { engine, net } = await fixture(t);
  t.mock.method(net, 'get', () => {
    throw Object.assign(new Error('altnames'), {
      code: 'ERR_TLS_CERT_ALTNAME_INVALID',
      reason: "Host: models.test. is not in the cert's altnames",
    });
  });
  await engine.prefetch();
  assert.equal(engine.prefetchState().status, 'failed');
  assert.equal(engine.prefetchState().reason, 'offline');
});
