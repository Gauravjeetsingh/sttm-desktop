// The microphone Autopilot listens through: the inputs, the one chosen (kept on this computer), and
// whether the system lets STTM hear it. Shared by the start screen (VoiceFollow.jsx) and the device step
// of the setup (SetupDevice.jsx).
const os = require('os');
const { isPhoneInput } = require('./phoneInputs');
const micReminder = require('./micReminder');

// A deviceId; empty = the system default. Per-computer convenience, so browser storage is enough.
const MIC_PREF_KEY = 'vf-mic-device';
const CHOSEN = 'vf-mic-chosen';

const readMicPref = () => {
  try {
    return window.localStorage.getItem(MIC_PREF_KEY) || '';
  } catch (e) {
    return '';
  }
};
const saveMicPref = (deviceId) => {
  try {
    if (deviceId) window.localStorage.setItem(MIC_PREF_KEY, deviceId);
    else window.localStorage.removeItem(MIC_PREF_KEY);
  } catch (e) {
    // Storage unavailable: the choice lasts for this run only.
  }
  window.dispatchEvent(new CustomEvent(CHOSEN, { detail: { deviceId } }));
};
// Told the deviceId each time a microphone is chosen, wherever it was. Returns the unsubscribe.
const onMicChosen = (fn) => {
  if (!window.addEventListener) return undefined;
  const listener = ({ detail }) => fn((detail && detail.deviceId) || '');
  window.addEventListener(CHOSEN, listener);
  return () => window.removeEventListener(CHOSEN, listener);
};

// A microphone picked by hand from `list`.
const pickMic = (list, deviceId) => {
  saveMicPref(deviceId);
  // An iPhone picked by hand is picked on purpose: no microphone warning for it.
  const picked = list.find((d) => d.deviceId === deviceId);
  if (picked && isPhoneInput(picked.label)) micReminder.choose(picked.label, 'phone');
};

// 'default' and 'communications' are aliases of real devices, so they are not listed; the alias still
// tells which real device is the system default.
const micsOf = (devices) => {
  const inputs = devices.filter((d) => d.kind === 'audioinput');
  const alias = inputs.find((d) => d.deviceId === 'default');
  return {
    list: inputs.filter((d) => d.deviceId !== 'default' && d.deviceId !== 'communications'),
    defaultGroup: alias ? alias.groupId : null,
  };
};
// The first list after the app opens takes a second or more (Chromium starts its audio service for it), the
// later ones almost nothing. So the last list is kept, to show at once while a new one is read.
let lastMics = null;
const knownMics = () => lastMics;
// Calls onMics with the inputs now and at every change. Returns the way to stop.
const watchMics = (onMics) => {
  const md = navigator.mediaDevices;
  if (!md || !md.enumerateDevices) return undefined;
  let live = true;
  const refresh = () =>
    md
      .enumerateDevices()
      .then((devices) => {
        lastMics = micsOf(devices);
        if (live) onMics(lastMics);
      })
      .catch(() => {});
  refresh();
  if (md.addEventListener) md.addEventListener('devicechange', refresh);
  return () => {
    live = false;
    if (md.removeEventListener) md.removeEventListener('devicechange', refresh);
  };
};
// What the picker shows: the chosen microphone, else the system default, else the first one.
const shownMicOf = ({ list, defaultGroup }, micId) =>
  list.find((d) => d.deviceId === micId) ||
  list.find((d) => defaultGroup && d.groupId === defaultGroup) ||
  list[0] ||
  null;

// Where "Open Settings" goes when the system has blocked the microphone, per platform.
const MIC_SETTINGS_URL = {
  darwin: 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone',
  win32: 'ms-settings:privacy-microphone',
};
const MIC_DENIED_DESC = {
  darwin: 'VOICE_FOLLOW.MIC_DENIED_DESC_MAC',
  win32: 'VOICE_FOLLOW.MIC_DENIED_DESC_WIN',
};
const micSettingsUrl = () => MIC_SETTINGS_URL[os.platform()];
const micDeniedText = () => MIC_DENIED_DESC[os.platform()] || 'VOICE_FOLLOW.MIC_DENIED_DESC';

// A capture error that means the microphone is blocked (not missing or busy).
const isMicBlocked = (e) => !!e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');

// The system permission: 'blocked' | 'allowed' | 'ask' (not asked yet) | '' (unknown: Linux, or no IPC).
const readMicAccess = async (ipcRenderer) => {
  if (!ipcRenderer || !ipcRenderer.invoke) return '';
  try {
    const access = await ipcRenderer.invoke('voice-follow:mic-access');
    if (access === 'denied' || access === 'restricted') return 'blocked';
    if (access === 'granted') return 'allowed';
    return access === 'not-determined' ? 'ask' : '';
  } catch (e) {
    return '';
  }
};

module.exports = {
  MIC_PREF_KEY,
  readMicPref,
  saveMicPref,
  onMicChosen,
  pickMic,
  micsOf,
  knownMics,
  watchMics,
  shownMicOf,
  micSettingsUrl,
  micDeniedText,
  isMicBlocked,
  readMicAccess,
};
