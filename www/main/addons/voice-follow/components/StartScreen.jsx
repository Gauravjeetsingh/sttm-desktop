// Autopilot before it has a verse: ready to start, starting, and listening. One screen whose wave stays
// where it is while the rest changes around it, and which fades over the verses when they come. It stays
// mounted under them, so Stop brings it back the same way. Motion and looks: _autopilot-start.scss.
import React, { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { i18n } from '../../../common/i18n';
import ListeningWave from './ListeningWave';
import MicAdvice from './MicAdvice';
import { MicBlocked, MicCard } from './MicCard';
import ModelDownload, { useModelDownload } from './ModelDownload';

const t = (key) => i18n.t(`VOICE_FOLLOW.${key}`);
const GLIDE_MS = 250;

// Texts that take each other's place: all in one spot as tall as the tallest, so nothing around it moves.
const Swap = ({ className, shown, children }) => (
  <div className={`vf-swap ${className}`}>
    {Object.entries(children).map(([name, content]) => (
      <span key={name} className={name === shown ? 'is-shown' : ''} aria-hidden={name !== shown}>
        {content}
      </span>
    ))}
  </div>
);
Swap.propTypes = {
  className: PropTypes.string.isRequired,
  shown: PropTypes.string.isRequired,
  children: PropTypes.objectOf(PropTypes.node).isRequired,
};

// Where the wave is in the panel. Beside open settings, or with a download under it, it cannot be in the
// same place before and after Start: it then glides there instead of jumping.
const placeOf = (wave) => {
  const panel = wave.closest('.vf-autopilot').getBoundingClientRect();
  const { left, top, width } = wave.getBoundingClientRect();
  return {
    x: left + width / 2 - panel.left,
    y: top - panel.top,
    size: `${panel.width} ${panel.height}`,
  };
};

// Start and Stop take each other's place, here and in the verses (.vf2-stop): for the keyboard the focus
// goes along, except into the verses. There Space and the arrows belong to the slides, and a Space meant
// for them must never stop Autopilot; for the same reason a click leaves no focus behind (see press).
const MAIN_BUTTONS = '.vf-start-go, .vf2-stop';
const carryFocus = (start) => {
  if (start.matches('.is-verses')) document.activeElement.blur();
  else {
    const button = start.querySelector('.vf-start-go');
    if (button) button.focus({ preventScroll: true });
  }
};

// What has to be carried over from one screen to the next: the wave's place and the focus.
const useCarryOver = (screen) => {
  const ref = useRef(null);
  const last = useRef(screen);
  // Read while drawing, when the page still shows the screen before.
  const changing = last.current !== screen && ref.current;
  const before = changing ? placeOf(ref.current.firstChild) : null;
  const onMain = changing && document.activeElement && document.activeElement.matches(MAIN_BUTTONS);
  const byKeyboard = onMain && document.activeElement.matches(':focus-visible');
  useLayoutEffect(() => {
    last.current = screen;
    if (byKeyboard) carryFocus(ref.current.closest('.vf-start'));
    else if (onMain) document.activeElement.blur();
    if (!before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const now = placeOf(ref.current.firstChild);
    const [x, y] = [before.x - now.x, before.y - now.y];
    if (before.size !== now.size || Math.abs(x) + Math.abs(y) < 1) return;
    ref.current.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
      duration: GLIDE_MS,
      easing: 'ease-out',
    });
  }, [screen]);
  return ref;
};

const StartScreen = ({ phase, problem, note, blocked, onMain, onRetry, guide, children }) => {
  const downloading = !!useModelDownload();
  const contentRef = useCarryOver(`${phase} ${downloading}`);
  const live = phase !== 'idle';
  const mic = (guide.shownMic && guide.shownMic.label) || '';

  const titles = {
    idle: problem ? problem.title : t('START_READY'),
    starting: t('STARTING'),
    listening: t('LISTENING_FOR'),
  };
  const title = live && phase !== 'starting' ? 'listening' : phase;
  const lines = {
    idle: problem ? problem.text : t('START_DESC'),
    live: note || (
      <span className="vf-start-mic" title={mic}>
        {mic && <i className="fa fa-microphone" aria-hidden="true" />}
        <span>{mic}</span>
      </span>
    ),
  };
  // Start and Stop are in the same place: the second click of a double click must not undo the first.
  const press = (e) => {
    if (e.detail) e.currentTarget.blur(); // a mouse click; the keyboard's has no count
    if (e.detail < 2) onMain();
  };

  return (
    <section className={`vf-start is-${phase}`}>
      <div className="vf-start-in" ref={contentRef}>
        <ListeningWave />
        {blocked && !live ? (
          <MicBlocked onRetry={onRetry} />
        ) : (
          <>
            <span className="vf-start-said" role="status">
              {phase === 'verses' ? '' : titles[title]}
            </span>
            <div aria-hidden="true">
              <Swap className="vf-start-title" shown={title}>
                {titles}
              </Swap>
            </div>
            <Swap
              className={`vf-start-line${problem ? ' is-problem' : ''}`}
              shown={live ? 'live' : 'idle'}
            >
              {lines}
            </Swap>
            <button
              type="button"
              className="vf-start-go disable-kb-shortcuts"
              onClick={press}
              title={t(live ? 'STOP' : 'START_TITLE')}
              aria-label={t(live ? 'STOP' : 'START_TITLE')}
            >
              <Swap className="vf-start-go-text" shown={live ? 'stop' : 'start'}>
                {{
                  start: t('START_TITLE'),
                  stop: (
                    <>
                      <i className="fa fa-stop" aria-hidden="true" /> {t('STOP_SHORT')}
                    </>
                  ),
                }}
              </Swap>
            </button>
            <ModelDownload starting={live} />
            {/* It keeps its room while listening, so the wave above stays where it is. */}
            <div className="vf-start-input">
              <MicCard
                mics={guide.mics}
                shown={guide.shownMic}
                loading={guide.loading}
                onPick={guide.onPickMic}
              />
              <MicAdvice label={mic} guide={guide} />
            </div>
          </>
        )}
        {children}
      </div>
    </section>
  );
};

StartScreen.propTypes = {
  // starting: Start was pressed, the microphone is not open yet. verses: out of sight, under the verses.
  phase: PropTypes.oneOf(['idle', 'starting', 'listening', 'verses']).isRequired,
  // Why it could not start, or stopped.
  problem: PropTypes.shape({ title: PropTypes.string, text: PropTypes.string }),
  // What it is doing, in place of the microphone's name (loading the model, opening a Shabad).
  note: PropTypes.string,
  // The system does not let STTM use the microphone.
  blocked: PropTypes.bool,
  onMain: PropTypes.func.isRequired, // Start, and Stop while it runs
  onRetry: PropTypes.func.isRequired,
  guide: PropTypes.shape({
    mics: PropTypes.arrayOf(PropTypes.object).isRequired,
    loading: PropTypes.bool, // they are not listed yet
    shownMic: PropTypes.object,
    onPickMic: PropTypes.func.isRequired,
  }).isRequired,
  children: PropTypes.node,
};

export default StartScreen;
