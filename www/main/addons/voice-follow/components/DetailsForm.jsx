// Who uses Khalis Autopilot here: Gurdwara Sahib, email and phone number, one of the last two being enough
// (../accessRequest.js). Asked once in the setup (AutopilotSetup.jsx), and edited from there, while approval
// is awaited (AutopilotGate.jsx), or from the settings (AutopilotSettingsPanel.jsx).
import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { i18n } from '../../../common/i18n';
import { checkDetails } from '../accessRequest';
import { saveAutopilotRequest, savedAutopilotDetails } from '../../../gradual-releases/autopilot';

const t = (key) => i18n.t(`VOICE_FOLLOW.${key}`);

const FIELDS = [
  {
    name: 'gurdwara',
    icon: 'fa-map-marker',
    label: 'DETAILS_GURDWARA',
    hint: 'DETAILS_GURDWARA_HINT',
  },
  {
    name: 'email',
    type: 'email',
    icon: 'fa-envelope',
    label: 'DETAILS_EMAIL',
    hint: 'DETAILS_EMAIL_HINT',
  },
  {
    name: 'phone',
    type: 'tel',
    icon: 'fa-phone',
    label: 'DETAILS_PHONE',
    hint: 'DETAILS_PHONE_HINT',
  },
];

// formId: the buttons are outside the form, and the one that sends it names this id. Otherwise `button` is
// the text key of its own submit button, beside Cancel. onSaving: the details are right and about to be
// saved; onSaved: they are.
const DetailsForm = ({ formId, button, onSaving, onSaved, onCancel }) => {
  const [given, setGiven] = useState(savedAutopilotDetails); // empty the first time
  const [wrong, setWrong] = useState([]);
  const onSubmit = (event) => {
    event.preventDefault();
    const checked = checkDetails(given);
    setWrong(checked.wrong);
    if (checked.wrong.length) {
      // To the first field to put right (neither email nor phone: the email).
      const first = FIELDS.findIndex(({ name }) => checked.wrong.includes(name));
      event.currentTarget.querySelectorAll('input')[first < 0 ? 1 : first].focus();
      return;
    }
    if (onSaving) onSaving();
    saveAutopilotRequest(checked.details);
    if (onSaved) onSaved();
  };

  return (
    <form id={formId} className="vf-ap-form" onSubmit={onSubmit} noValidate>
      {FIELDS.map(({ name, type = 'text', icon, label, hint }, index) => {
        // With neither an email nor a phone number, both are marked and the email says why.
        const noContact = name !== 'gurdwara' && wrong.includes('contact');
        const isWrong = noContact || wrong.includes(name);
        const error = noContact ? 'CONTACT' : name.toUpperCase();
        return (
          <label key={name} className={`vf-ap-field${isWrong ? ' is-wrong' : ''}`}>
            <span className="vf-ap-field-label">
              <span>{t(label)}</span>
              {isWrong && !(noContact && name === 'phone') && (
                <span className="vf-ap-field-error">{t(`DETAILS_NEED_${error}`)}</span>
              )}
            </span>
            <span className="vf-ap-field-box">
              <i className={`fa ${icon}`} aria-hidden="true" />
              {/* Typed text, so not the app's shortcuts (useKeys.js), which take Space and the arrows. */}
              <input
                className="disable-kb-shortcuts"
                type={type}
                spellCheck={false}
                autoFocus={index === 0}
                value={given[name]}
                placeholder={t(hint)}
                aria-invalid={isWrong}
                onChange={(event) => setGiven({ ...given, [name]: event.target.value })}
              />
            </span>
          </label>
        );
      })}
      {formId ? (
        <div className="vf-ap-form-note">{t('DETAILS_DESC')}</div>
      ) : (
        <div className="vf-ap-form-buttons">
          <button type="button" className="vf2-switch" onClick={onCancel}>
            {t('DETAILS_CANCEL')}
          </button>
          <button type="submit" className="vf2-switch is-primary">
            {t(button)}
          </button>
        </div>
      )}
    </form>
  );
};

DetailsForm.propTypes = {
  formId: PropTypes.string,
  button: PropTypes.string,
  onSaving: PropTypes.func,
  onSaved: PropTypes.func,
  onCancel: PropTypes.func,
};

export default DetailsForm;
