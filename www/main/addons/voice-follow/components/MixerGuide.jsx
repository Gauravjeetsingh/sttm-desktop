// The short guide to the mixer, opened by "Read Guide" on the microphone advice (MicAdvice.jsx): three steps
// on one card. "How to connect" goes on to the long one, a question at a time (ConnectGuide.jsx).
import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { i18n } from '../../../common/i18n';
import usePopup from './usePopup';

const t = (key) => i18n.t(`VOICE_FOLLOW.MIXER_GUIDE.${key}`);
const STEPS = ['CONNECT', 'SELECT', 'CHECK'];

const MixerGuide = ({ inSetup = false, onClose, onConnect }) => {
  const cardRef = useRef(null);
  usePopup(cardRef, onClose);

  return createPortal(
    <div className="vf-cg-shade vf-mg-shade" role="presentation" onClick={onClose}>
      <div
        className="vf-mg"
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vf-mg-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="vf-mg-head">
          <h2 id="vf-mg-title">{t('TITLE')}</h2>
          <button
            type="button"
            className="vf-cg-close"
            onClick={onClose}
            aria-label={t('CLOSE')}
            title={t('CLOSE')}
          >
            <i className="fa fa-times" aria-hidden="true" />
          </button>
        </div>
        <ol>
          {STEPS.map((step) => (
            <li key={step}>
              <b>{t(`${step}_TITLE`)}</b> {t(step)}
            </li>
          ))}
        </ol>
        <p>{t('NO_SIGNAL')}</p>
        <div className="vf-mg-foot">
          <button type="button" className="vf-mg-back" onClick={onClose}>
            {t(inSetup ? 'BACK' : 'CLOSE')}
          </button>
          <button
            type="button"
            className="vf-setup-button is-primary vf-mg-how"
            onClick={onConnect}
          >
            {t('HOW')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

MixerGuide.propTypes = {
  inSetup: PropTypes.bool, // opened from the setup, where closing it goes back to
  onClose: PropTypes.func.isRequired,
  onConnect: PropTypes.func.isRequired,
};

export default MixerGuide;
