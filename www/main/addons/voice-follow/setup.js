// The Autopilot setup, shown once on a computer before Autopilot is first used:
//   welcome -> details (who uses it) -> device (computer and microphone) -> review -> Autopilot starts.
// Where Autopilot is on request (access.js), the wait for our approval comes after the details. A place
// that only asks to sign in never asks for the details, so it has no such step.
//
// Where somebody is in it is kept on this computer, so a setup left halfway goes on from there:
//   'welcome' | 'details' | 'pending' (details given, approval awaited) | 'device' | 'review'
// Nothing is kept before it begins and after it ends. So details given with nothing kept were given in an
// earlier version, or the setup is done: no setup, and no welcome.
const SETUP_KEY = 'vfSetup';
const WELCOMED_KEY = 'vfWelcomed';
const KEPT = ['welcome', 'details', 'pending', 'device', 'review'];

const store = () => (typeof localStorage === 'undefined' ? null : localStorage);

const readSetup = (storage = store()) => {
  try {
    const kept = storage && storage.getItem(SETUP_KEY);
    return KEPT.includes(kept) ? kept : '';
  } catch (_) {
    return '';
  }
};

const writeSetup = (kept, storage = store()) => {
  try {
    storage.setItem(SETUP_KEY, kept);
  } catch (_) {
    // Storage unavailable: it lasts while the pane is on screen.
  }
};

const readWelcomed = (storage = store()) => {
  try {
    return !!storage && storage.getItem(WELCOMED_KEY) === '1';
  } catch (_) {
    return false;
  }
};

const endSetup = (storage = store()) => {
  try {
    storage.setItem(WELCOMED_KEY, '1');
    storage.removeItem(SETUP_KEY);
  } catch (_) {
    // Storage unavailable: where details are not asked, the setup shows again at the next launch.
  }
};

// The step to show now, or '' for none. access: accessFor() in access.js; filled: the details are given;
// kept: readSetup(); welcomed: the welcome was seen to its end here, in this version or an earlier one.
const setupStep = ({ access, filled, kept, welcomed }) => {
  if (access === 'details') return !kept || kept === 'welcome' ? 'welcome' : 'details';
  if (access !== 'open') return '';
  if (kept === 'pending') return 'device'; // approved meanwhile
  if (kept === 'details' && !filled) return 'device'; // the details are not asked here any more
  if (kept) return kept;
  return filled || welcomed ? '' : 'welcome';
};

// The numbered steps.
const stepsFor = ({ access, filled }) =>
  access === 'details' || filled ? ['details', 'device', 'review'] : ['device', 'review'];

// What to keep once the details are sent. onRequest: they are not enough here, we approve them first.
const afterDetails = (onRequest) => (onRequest ? 'pending' : 'device');

module.exports = {
  SETUP_KEY,
  WELCOMED_KEY,
  readSetup,
  writeSetup,
  readWelcomed,
  endSetup,
  setupStep,
  stepsFor,
  afterDetails,
};
