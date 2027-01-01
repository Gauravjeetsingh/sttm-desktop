// The voice models' download, along the foot of the Autopilot setup (AutopilotSetup.jsx). It starts once the
// details are given and goes on while the setup does (engine/prefetch.js). When it is done, the computer
// check runs once by itself, and only a computer below the minimum is told about it.
import React, { useEffect } from 'react';
import { i18n } from '../../../common/i18n';
import { usePrefetch } from './ModelDownload';
import { checkQuietly, speedOf, useHwCheck } from './HwCheck';

const engine = require('../engine');

const CHECK_AFTER_MS = 1500; // the ready line is drawn first: loading the model keeps the computer busy

// Each step of the setup draws its own strip, and the check goes on from one to the next. With none left the
// setup is over (Start) or left, and the check must not hold anything up.
let shown = 0;

const t = (key, vars) => i18n.t(`VOICE_FOLLOW.SETUP_DOWNLOAD.${key}`, vars);

/** Start getting the voice models now. Safe to call again: it happens once, and a failed one starts over. */
export const startSetupDownload = () => {
  engine.prefetch();
};

const SetupDownload = () => {
  const { status, percent, mb, totalMb, fetched, reason } = usePrefetch();
  const { result } = useHwCheck();
  const isDone = status === 'done';

  useEffect(() => {
    if (!isDone) return undefined;
    shown += 1;
    const timer = setTimeout(() => checkQuietly(() => shown === 0), CHECK_AFTER_MS);
    return () => {
      clearTimeout(timer);
      shown -= 1;
    };
  }, [isDone]);

  if (status === 'downloading') {
    return (
      <div className="vf-setup-dl" key="downloading">
        <div className="vf-setup-dl-row">
          <span className="vf-setup-dl-title">{t('TITLE')}</span>
          <span className="vf-setup-dl-size">{t('PROGRESS', { mb, totalMb })}</span>
        </div>
        <div
          className="vf-setup-dl-bar"
          role="progressbar"
          aria-label={t('TITLE')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
        <div className="vf-setup-dl-note">{t('MEANWHILE')}</div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="vf-setup-dl is-failed" key="failed" role="alert">
        <i className="fa fa-exclamation-triangle" aria-hidden="true" />
        <div className="vf-setup-dl-text">
          <div className="vf-setup-dl-title">{t('FAILED')}</div>
          <div className="vf-setup-dl-note">{t(`FAILED_${reason.toUpperCase()}`)}</div>
        </div>
        {reason !== 'install' && (
          <button
            type="button"
            className="vf-setup-dl-retry disable-kb-shortcuts"
            onClick={startSetupDownload}
          >
            {t('RETRY')}
          </button>
        )}
      </div>
    );
  }

  const isBelow = isDone && !!result && !result.error && result.verdict === 'below';
  if (isBelow) {
    return (
      <div className="vf-setup-dl is-below" key="below" role="status">
        <i className="fa fa-exclamation-triangle" aria-hidden="true" />
        <div className="vf-setup-dl-text">
          <div className="vf-setup-dl-title">{i18n.t('VOICE_FOLLOW.HW_BELOW')}</div>
          <div className="vf-setup-dl-note">{speedOf(result)}</div>
        </div>
      </div>
    );
  }
  if (!isDone || !fetched) return null; // everything was here already
  return (
    <div className="vf-setup-dl is-ready" key="ready" role="status">
      <i className="fa fa-check" aria-hidden="true" />
      <div className="vf-setup-dl-title">{t('READY')}</div>
    </div>
  );
};

export default SetupDownload;
