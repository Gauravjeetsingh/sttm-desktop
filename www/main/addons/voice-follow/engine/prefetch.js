// Getting the voice models ahead of the first Start, while Autopilot is being set up (SetupDownload.jsx).
// Only files are fetched: nothing is loaded into memory. First what Start has to wait for (the speech
// model this computer runs and the sound classifier, together, as one progress), then the rest quietly.
// Each file is downloaded once (model-manager.js, download): a Start pressed meanwhile waits for the same
// one. Like there, Start does not need the classifier, so one that cannot be had does not fail this.
const modelManager = require('./model-manager');
const speechMusic = require('./speech-music');

const MB = 1e6;

// status: 'idle' | 'downloading' | 'done' | 'failed'. fetched: there was something to download.
// reason (failed): 'offline' | 'space' | 'refused' | 'install'; message: the same, in the engine's words.
const IDLE = { status: 'idle', percent: 0, mb: 0, totalMb: 0, fetched: false };
let now = IDLE;
const listeners = new Set();
const set = (change) => {
  const next = { ...now, ...change };
  if (Object.keys(next).every((key) => next[key] === now[key])) return;
  now = next;
  listeners.forEach((fn) => fn(now));
};

const state = () => now;
/** Told at every new whole percent or MB and at every change of status. Returns the unsubscribe. */
const onChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// Download `files` ([{ source, dest, optional }]) at the same time, as one progress.
const fetchTogether = async (files) => {
  const parts = files.map((file) => ({ ...file, at: modelManager.partSize(file.dest) }));
  const tell = () => {
    const wanted = parts.filter((part) => !part.given);
    const sum = (of) => wanted.reduce((total, part) => total + of(part), 0);
    const [at, bytes] = [sum((part) => part.at), sum((part) => part.source.bytes)];
    set({
      percent: bytes ? Math.min(100, Math.floor((at / bytes) * 100)) : 100,
      mb: Math.round(at / MB),
      totalMb: Math.round(bytes / MB),
    });
  };
  tell();
  await Promise.all(
    parts.map(async (part) => {
      /* eslint-disable no-param-reassign */
      try {
        await modelManager.download(part.source, part.dest, (at) => {
          part.at = at;
          tell();
        });
        part.at = part.source.bytes;
      } catch (e) {
        if (!part.optional) throw e;
        part.given = true; // given up: no longer waited for, so no longer counted
      }
      /* eslint-enable no-param-reassign */
      tell();
    }),
  );
};

// Ours, each with its text in the panel. Node's certificate errors carry a `reason` of their own.
const REASONS = ['offline', 'space', 'refused', 'install'];

let running = null;

/**
 * Get the voice models now. Safe to call again: one run at a time, nothing when all is here, and after a
 * failure it goes on from where it stopped. Never rejects (see state()). Resolves when Start needs no
 * download any more.
 *
 * @param {object} first The speech model this computer starts with
 */
const start = (first) => {
  if (running) return running;
  running = (async () => {
    try {
      const model = modelManager.missingFile(first);
      const classifier = speechMusic.missingFile();
      const files = [model, classifier && { ...classifier, optional: true }].filter(Boolean);
      if (files.length) {
        set({
          ...IDLE,
          status: 'downloading',
          fetched: true,
          reason: undefined,
          message: undefined,
        });
        await fetchTogether(files);
        modelManager.removeOldModels();
      }
      set({ status: 'done', percent: 100, reason: undefined, message: undefined });
      modelManager.fetchAll().catch(() => {}); // the other speech model; else at a later start
    } catch (e) {
      const { reason, message } = REASONS.includes(e.reason) ? e : modelManager.problem(e);
      set({ status: 'failed', reason, message });
    } finally {
      running = null;
    }
  })();
  return running;
};

module.exports = { start, state, onChange };
