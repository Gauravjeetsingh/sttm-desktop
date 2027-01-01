// The Autopilot setup, in the Autopilot tab before its first use (which step, and for whom: ../setup.js).
// The voice models are downloaded meanwhile, from when Autopilot is open here.
import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useStoreActions, useStoreState } from 'easy-peasy';
import { i18n } from '../../../common/i18n';
import {
  afterDetails,
  endSetup,
  readSetup,
  readWelcomed,
  setupStep,
  stepsFor,
  writeSetup,
} from '../setup';
import AutopilotWelcome from './AutopilotWelcome';
import DetailsForm from './DetailsForm';
import SetupDevice from './SetupDevice';
import { usePrefetch } from './ModelDownload';
import SetupDownload, { startSetupDownload } from './SetupDownload';
import SetupFrame from './SetupFrame';

const { shell } = require('electron');
const { WHATSAPP_URL } = require('./guideLinks');
const { watchMics } = require('./micChoice');

const t = (key) => i18n.t(`VOICE_FOLLOW.${key}`);
const FORM_ID = 'vf-setup-details';

const POINTS = [
  { icon: 'fa-exclamation-circle', name: 'MISTAKES' },
  { icon: 'fa-microphone', name: 'BEST' },
  { icon: 'fa-search', name: 'CONTROL' },
];

const Review = () => (
  <div className="vf-setup-review">
    <ul>
      {POINTS.map(({ icon, name }) => (
        <li key={name}>
          <i className={`fa ${icon}`} aria-hidden="true" />
          <div>
            <b>{t(`SETUP.${name}_TITLE`)}</b>
            <span>{t(`SETUP.${name}`)}</span>
          </div>
        </li>
      ))}
    </ul>
    <div className="vf-setup-group">
      <i className="fa fa-whatsapp" aria-hidden="true" />
      <div>
        <b>{t('SETUP.GROUP_TITLE')}</b>
        <span>{t('SETUP.GROUP')}</span>
      </div>
      <button
        type="button"
        className="vf-setup-button disable-kb-shortcuts"
        onClick={() => shell.openExternal(WHATSAPP_URL)}
      >
        {t('SETUP.GROUP_BUTTON')}
      </button>
    </div>
  </div>
);

/** { step, keep, end }: the step to show ('' = none), and how to move to another one or finish. */
export const useAutopilotSetup = (access) => {
  const { filled } = useStoreState((state) => state.app.autopilotRequest);
  const [kept, setKept] = useState(readSetup);
  const [welcomed, setWelcomed] = useState(readWelcomed);
  return {
    step: setupStep({ access, filled, kept, welcomed }),
    keep: (next) => {
      writeSetup(next);
      setKept(next);
    },
    end: () => {
      endSetup();
      setKept('');
      setWelcomed(true);
    },
  };
};

const AutopilotSetup = ({ access, step, keep, end }) => {
  const { autopilotLevel, autopilotRequest } = useStoreState((state) => state.app);
  const { status: download } = usePrefetch();
  const { setAutopilotStartAsked } = useStoreActions((actions) => actions.app);
  const { filled } = autopilotRequest;
  // The microphones are listed from the first screen on, so the device step has them at once. This does not
  // open any of them.
  useEffect(() => watchMics(() => {}), []);
  const steps = stepsFor({ access, filled });
  const at = steps.indexOf(step);
  const downloads = access === 'open' && at >= 0;
  useEffect(() => {
    if (downloads) startSetupDownload();
  }, [downloads]);

  if (step === 'welcome') {
    return <AutopilotWelcome steps={steps} onNext={() => keep(steps[0])} />;
  }

  const onRequest = autopilotLevel === 'approval' && !autopilotRequest.approved;
  const start = () => {
    end();
    setAutopilotStartAsked(true);
  };
  const next = {
    details: { label: t(onRequest ? 'DETAILS_BUTTON_APPROVAL' : 'SETUP.NEXT'), form: FORM_ID },
    device: { label: t('SETUP.NEXT'), onClick: () => keep('review') },
    // Not before the voice models are here; a failed download has its Retry below (SetupDownload.jsx).
    review: {
      label: t(downloads && download === 'downloading' ? 'SETUP.DOWNLOADING' : 'SETUP.START'),
      onClick: start,
      disabled: downloads && download !== 'done',
    },
  }[step];

  return (
    <SetupFrame
      key={step}
      title={t(`SETUP.${step.toUpperCase()}_TITLE`)}
      at={at + 1}
      of={steps.length}
      back={{ label: t('SETUP.BACK'), onClick: () => keep(steps[at - 1] || 'welcome') }}
      next={next}
      foot={downloads && <SetupDownload />}
    >
      {step === 'details' && (
        // Kept first: access can open as the details are saved.
        <DetailsForm formId={FORM_ID} onSaving={() => keep(afterDetails(onRequest))} />
      )}
      {step === 'device' && <SetupDevice />}
      {step === 'review' && <Review />}
    </SetupFrame>
  );
};

AutopilotSetup.propTypes = {
  access: PropTypes.string.isRequired,
  step: PropTypes.oneOf(['welcome', 'details', 'device', 'review']).isRequired,
  keep: PropTypes.func.isRequired,
  end: PropTypes.func.isRequired,
};

export default AutopilotSetup;
