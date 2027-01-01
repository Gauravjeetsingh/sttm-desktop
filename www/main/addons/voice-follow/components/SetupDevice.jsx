// Autopilot setup, the device step: the computer, the microphone and its level (AutopilotSetup.jsx draws
// the heading and the buttons around it). Nothing here holds the setup up: it warns, and Next goes on.
import React, { useEffect, useState } from 'react';
import { i18n } from '../../../common/i18n';
import { useInputLevel } from '../../../common/mic-check';
import { quickCheck } from '../engine/quickCheck';
import MicAdvice from './MicAdvice';
import { MicBlocked, MicCard, MicNotice } from './MicCard';

const { ipcRenderer } = require('electron');
const {
  isMicBlocked,
  knownMics,
  onMicChosen,
  pickMic,
  readMicAccess,
  readMicPref,
  shownMicOf,
  watchMics,
} = require('./micChoice');

const t = (key, vars) => i18n.t(`VOICE_FOLLOW.${key}`, vars);
const s = (key, vars) => t(`SETUP_DEVICE.${key}`, vars);

const BARS = Array.from({ length: 36 }, (_, k) => k);
const ICON = { good: 'fa-check-circle', care: 'fa-exclamation-triangle' };

// What is heard from the input (MicAdvice.jsx says it, or warns about the kind of input).
const adviceFor = (heard) => {
  if (heard === false)
    return { tone: 'care', title: s('SILENT'), text: s('SILENT_TEXT'), guide: true };
  return { tone: 'good', title: s('EXTERNAL'), text: s('EXTERNAL_TEXT'), guide: true };
};

const SetupDevice = () => {
  const [computer] = useState(() => quickCheck());
  const [access, setAccess] = useState(null); // null: not read yet; then as readMicAccess says
  const [mics, setMics] = useState(knownMics); // null: not listed yet
  const [micId, setMicId] = useState(readMicPref);
  const [heardId, setHeardId] = useState(null); // the input sound came from
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => onMicChosen(setMicId), []);

  // Read now and each time STTM comes back to the front: it may just have been allowed in the settings.
  const checkAccess = () => readMicAccess(ipcRenderer).then(setAccess);
  useEffect(() => {
    checkAccess();
    window.addEventListener('focus', checkAccess);
    return () => window.removeEventListener('focus', checkAccess);
  }, []);

  const allowed = access === 'allowed' || access === '';
  const shown = mics ? shownMicOf(mics, micId) : null;
  // One at a time: the guide opens the same input for its own level.
  const { level, heard } = useInputLevel(
    shown ? shown.deviceId : '',
    allowed && !!shown && !guideOpen,
  );
  // Once heard, a pause in the singing is not a fault.
  useEffect(() => {
    if (heard && shown) setHeardId(shown.deviceId);
  }, [heard]);
  // Another input picked: each is listened to anew, so one that has gone dead since is found out.
  useEffect(() => setHeardId(null), [shown && shown.deviceId]);
  // The names of the inputs appear only once the microphone was opened, so they are read again then.
  const opened = heard !== null;
  useEffect(() => watchMics(setMics), [access, opened]);

  // The system asks; its answer is read after that.
  const allow = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      if (isMicBlocked(e)) {
        setAccess('blocked');
        return;
      }
    }
    checkAccess();
  };
  const pick = (deviceId) => pickMic(mics.list, deviceId);

  const noInput = allowed && !!mics && !mics.list.length;
  const ready = allowed && !!shown;

  let card; // or, in its place, what stands between STTM and a microphone
  if (access === 'blocked') card = <MicBlocked onRetry={checkAccess} />;
  else if (access === 'ask')
    card = (
      <MicNotice title={s('ASK_TITLE')} text={s('ASK_TEXT')}>
        <button
          type="button"
          className="vf2-switch is-primary disable-kb-shortcuts"
          onClick={allow}
        >
          {s('ASK_BUTTON')}
        </button>
      </MicNotice>
    );
  else if (noInput) card = <MicNotice title={s('NO_INPUT')} text={s('NO_INPUT_TEXT')} />;
  else
    card = (
      <MicCard
        mics={mics ? mics.list : []}
        shown={shown}
        loading={!mics}
        disabled={!ready}
        onPick={pick}
      >
        <div className="vf-sd-level">
          <span>{s('LEVEL')}</span>
          <span className="vf-sd-bars" aria-hidden="true">
            {BARS.map((k) => (
              <i key={k} className={level * BARS.length > k ? 'is-lit' : ''} />
            ))}
          </span>
        </div>
      </MicCard>
    );

  return (
    <div className="vf-setup-device">
      <div className={`vf-sd-computer ${computer.ok ? 'is-good' : 'is-care'}`}>
        <i className={`fa ${ICON[computer.ok ? 'good' : 'care']}`} aria-hidden="true" />
        <span>
          {computer.ok
            ? s('COMPUTER_OK')
            : s(`COMPUTER_${computer.why.toUpperCase()}`, { gb: computer.ramGb })}
        </span>
      </div>

      {card}

      <MicAdvice
        label={ready ? shown.label : ''}
        other={ready ? adviceFor(shown.deviceId === heardId || heard) : null}
        guide={{
          mics: mics ? mics.list : [],
          shownMic: shown,
          chosenMic: micId,
          onPickMic: pick,
          startLabel: s('GUIDE_DONE'),
        }}
        onOpen={setGuideOpen}
      />
    </div>
  );
};

export default SetupDevice;
