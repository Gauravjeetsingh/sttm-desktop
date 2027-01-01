// What to know about the microphone picked, under its card on the start screen (StartScreen.jsx) and in the
// setup (SetupDevice.jsx). For as long as the input is not the mixer (rules: micReminder.js) that is a
// warning, which cannot be closed. Its button opens a short guide (MixerGuide.jsx), and from there
// the connection guide (ConnectGuide.jsx): one question at a time, from the livestream computer to the mixer
// heard through the right input.
import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { i18n } from '../../../common/i18n';
import { micKind } from '../../../common/mic-check';
import ConnectGuide from './ConnectGuide';
import MixerGuide from './MixerGuide';

const { choose, reminderKind, shouldWarn, subscribe } = require('./micReminder');

const t = (key) => i18n.t(`VOICE_FOLLOW.${key}`);
const ICON = { good: 'fa-check', care: 'fa-exclamation-triangle' };
const TITLE = {
  laptop: 'MIC_ADVICE_LAPTOP',
  webcam: 'MIC_ADVICE_WEBCAM',
  phone: 'MIC_ADVICE_PHONE',
  bluetooth: 'MIC_ADVICE_BLUETOOTH',
};

const MicAdvice = ({ label = '', guide = {}, other = null, onOpen = () => {} }) => {
  const [, redraw] = useState(0);
  const [reading, setReading] = useState(false); // the short guide
  const [open, setOpen] = useState(false); // the connection guide
  useEffect(() => subscribe(() => redraw((n) => n + 1)), []);
  const show = (opened) => {
    setOpen(opened);
    onOpen(opened);
  };

  const kind = reminderKind(micKind(label), label);
  // An input that is not heard at all comes first, whatever its kind.
  const advice =
    shouldWarn(kind, label) && !(other && other.tone === 'care')
      ? { tone: 'care', title: t(TITLE[kind]), text: t(`${TITLE[kind]}_TEXT`), guide: true }
      : other;

  // The guides have their own places here, whatever the advice, so it stays open, on the same screen,
  // when the input picked in it changes that: the mixer picked makes the warning go, a webcam picked
  // brings it back.
  return (
    <>
      {advice && (
        <div className={`vf-sd-advice is-${advice.tone}`}>
          {/* Keyed: Font Awesome swaps the icon for an svg, which React cannot change in place. */}
          <span key={advice.tone} className="vf-sd-tone" aria-hidden="true">
            <i className={`fa ${ICON[advice.tone]}`} />
          </span>
          <div className="vf-sd-text" role="status">
            <b>{advice.title}</b>
            <span>{advice.text}</span>
          </div>
          {advice.guide && (
            <button
              type="button"
              className="vf2-switch disable-kb-shortcuts"
              onClick={() => setReading(true)}
            >
              <i className="fa fa-book" aria-hidden="true" /> {t('SETUP_DEVICE.GUIDE')}
            </button>
          )}
        </div>
      )}
      {reading && (
        <MixerGuide
          inSetup={!!guide.startLabel}
          onClose={() => setReading(false)}
          onConnect={() => {
            setReading(false);
            show(true);
          }}
        />
      )}
      {open && (
        <ConnectGuide
          {...guide}
          onPhone={
            guide.onPhone &&
            (() => {
              show(false);
              guide.onPhone();
            })
          }
          onClose={() => show(false)}
          onChoose={(choice) => {
            show(false);
            // About the input picked now, which may not be the one the guide was opened for. The other
            // answers only close the guide: the warning stays.
            if (choice === 'mixer') choose(label, 'mixer');
          }}
        />
      )}
    </>
  );
};

MicAdvice.propTypes = {
  label: PropTypes.string,
  // For the connection guide: the inputs, the one picked, and what its buttons do
  // ({ mics, shownMic, chosenMic, onPickMic, onStart or startLabel, and onPhone where a phone can be the
  // microphone }).
  guide: PropTypes.shape({
    mics: PropTypes.arrayOf(PropTypes.object),
    shownMic: PropTypes.object,
    chosenMic: PropTypes.string,
    onPickMic: PropTypes.func,
    onPhone: PropTypes.func,
    onStart: PropTypes.func,
    startLabel: PropTypes.string,
  }),
  // What was heard from it: { tone, title, text, guide }. Shown where there is nothing to warn about, and
  // before the warning where it is a fault ('care').
  other: PropTypes.shape({
    tone: PropTypes.oneOf(['good', 'care']).isRequired,
    title: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
    guide: PropTypes.bool,
  }),
  // Told when the guide opens and closes.
  onOpen: PropTypes.func,
};

export default MicAdvice;
