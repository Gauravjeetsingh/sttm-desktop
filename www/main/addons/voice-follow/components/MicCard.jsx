// The microphone as Autopilot shows it, on the start screen (StartScreen.jsx) and in the device step of the
// setup (SetupDevice.jsx): the card with the input picker, and the card that takes its place when there is
// no microphone to hear. Looks: _autopilot-mic.scss.
import React from 'react';
import PropTypes from 'prop-types';
import { i18n } from '../../../common/i18n';

const { shell } = require('electron');
const { micDeniedText, micSettingsUrl } = require('./micChoice');

const t = (key) => i18n.t(`VOICE_FOLLOW.${key}`);

// children: what goes under the picker (the setup's live level).
export const MicCard = ({ mics, shown, loading, disabled, onPick, children }) => (
  <div className="vf-sd-card">
    <label className="vf-sd-input">
      {/* The select is the whole row, its icon and name lying on it, so a click anywhere opens it. */}
      <i className="fa fa-microphone" aria-hidden="true" />
      <span className="vf-sd-label">{t('SETUP_DEVICE.INPUT')}</span>
      <select
        className="disable-kb-shortcuts"
        aria-label={t('SETUP_DEVICE.INPUT')}
        value={shown ? shown.deviceId : ''}
        disabled={disabled || loading}
        aria-busy={loading}
        title={t('CHOOSE_MIC')}
        onChange={(e) => onPick(e.target.value)}
      >
        {!shown && <option value="">{t(loading ? 'MICS_LOADING' : 'DEFAULT_MIC')}</option>}
        {mics.map((d) => (
          <option key={d.deviceId} value={d.deviceId}>
            {d.label || t('DEFAULT_MIC')}
          </option>
        ))}
      </select>
      <i className="fa fa-angle-down" aria-hidden="true" />
    </label>
    {children}
  </div>
);
MicCard.propTypes = {
  mics: PropTypes.arrayOf(PropTypes.object).isRequired,
  shown: PropTypes.object,
  loading: PropTypes.bool, // the microphones are not listed yet
  disabled: PropTypes.bool,
  onPick: PropTypes.func.isRequired,
  children: PropTypes.node,
};

export const MicNotice = ({ title, text, children }) => (
  <div className="vf-sd-card vf-sd-notice" role="status">
    <i className="fa fa-microphone-slash" aria-hidden="true" />
    <div className="vf-sd-text">
      <b>{title}</b>
      <span>{text}</span>
    </div>
    {children && <div className="vf-sd-actions">{children}</div>}
  </div>
);
MicNotice.propTypes = {
  title: PropTypes.string.isRequired,
  text: PropTypes.string.isRequired,
  children: PropTypes.node, // its buttons
};

// The system does not let STTM hear: the way to its setting, and another try.
export const MicBlocked = ({ onRetry }) => {
  const settingsUrl = micSettingsUrl();
  return (
    <MicNotice title={t('MIC_DENIED_TITLE')} text={i18n.t(micDeniedText())}>
      {settingsUrl && (
        <button
          type="button"
          className="vf2-switch is-primary disable-kb-shortcuts"
          onClick={() => shell.openExternal(settingsUrl)}
        >
          {t('OPEN_SETTINGS')}
        </button>
      )}
      <button type="button" className="vf2-switch disable-kb-shortcuts" onClick={onRetry}>
        {t('TRY_AGAIN')}
      </button>
    </MicNotice>
  );
};
MicBlocked.propTypes = { onRetry: PropTypes.func.isRequired };
