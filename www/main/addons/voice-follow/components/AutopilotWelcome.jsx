// The first screen of the Autopilot setup (AutopilotSetup.jsx): what is coming, step by step.
import React from 'react';
import PropTypes from 'prop-types';
import { i18n } from '../../../common/i18n';

const t = (key) => i18n.t(`VOICE_FOLLOW.SETUP.${key}`);

// The sound wave behind the title: the same shape on both sides, low in the middle.
const BARS = 96;
const peak = (x, at, width) => Math.exp(-(((x - at) / width) ** 2));
const WAVE = Array.from({ length: BARS }, (_, i) => {
  const x = Math.min(i, BARS - 1 - i) / (BARS - 1);
  const tall = 20 * peak(x, 0.06, 0.02) + 76 * peak(x, 0.14, 0.04) + 42 * peak(x, 0.25, 0.04);
  return { x: i * 10 + 5, half: 3 + tall * (0.9 + 0.1 * Math.cos(i * 1.4)), delay: -(i % 7) * 0.5 };
});

const AutopilotWelcome = ({ steps, onNext }) => (
  <div className="vf-autopilot vf-setup-screen">
    <div className="vf-setup is-welcome">
      <div className="vf-setup-hero">
        <svg
          className="vf-setup-wave"
          viewBox={`0 0 ${BARS * 10} 200`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {WAVE.map(({ x, half, delay }) => (
            <path
              key={x}
              d={`M${x} ${100 - half}v${2 * half}`}
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
        </svg>
        <div className="vf-setup-welcome-title">
          <h2>{t('WELCOME_TITLE')}</h2>
          <span>{t('WELCOME_BY')}</span>
        </div>
      </div>
      <p className="vf-setup-lead">{t('WELCOME_LEAD')}</p>
      <ol className="vf-setup-plan">
        {steps.map((step, i) => (
          <li key={step} title={t(`PLAN_${step.toUpperCase()}`)}>
            {i + 1}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="vf-setup-button is-primary disable-kb-shortcuts"
        onClick={onNext}
        autoFocus
      >
        {t('WELCOME_BUTTON')}
      </button>
    </div>
  </div>
);

AutopilotWelcome.propTypes = {
  steps: PropTypes.arrayOf(PropTypes.string).isRequired,
  onNext: PropTypes.func.isRequired,
};

export default AutopilotWelcome;
