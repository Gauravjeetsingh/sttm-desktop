// One screen of the Autopilot setup (AutopilotSetup.jsx, and the details edited while approval is awaited,
// AutopilotGate.jsx): heading, how far along it is, the body, and the buttons, which stay in view while
// the body scrolls. The heading takes the focus, so the keyboard goes on from the top of each step.
import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { i18n } from '../../../common/i18n';

const SetupFrame = ({ title, at, of, back, next, foot, children }) => {
  const headingRef = useRef();
  useEffect(() => {
    // A field that took the focus itself (the details form) keeps it.
    const screen = headingRef.current.closest('.vf-setup-screen');
    if (!screen.contains(document.activeElement)) headingRef.current.focus();
  }, []);

  return (
    <div className="vf-autopilot vf-setup-screen">
      <div className="vf-setup">
        <section className="vf-setup-step" aria-label={title}>
          <header className="vf-setup-head">
            <h2 ref={headingRef} tabIndex={-1} className="vf-setup-title disable-kb-shortcuts">
              {title}
            </h2>
            {of > 0 && (
              <div className="vf-setup-count">
                <span>{i18n.t('VOICE_FOLLOW.SETUP.STEP', { at, of })}</span>
                <span className="vf-setup-bars" aria-hidden="true">
                  {Array.from({ length: of }, (_, i) => (
                    <i key={i} className={i < at ? 'is-done' : ''} />
                  ))}
                </span>
              </div>
            )}
          </header>
          <div className="vf-setup-body">{children}</div>
          {/* disable-kb-shortcuts: the app's own shortcuts take Space, which has to press the button. */}
          <footer className="vf-setup-buttons">
            <button
              type="button"
              className="vf-setup-button disable-kb-shortcuts"
              onClick={back.onClick}
            >
              {back.label}
            </button>
            <button
              type={next.form ? 'submit' : 'button'}
              form={next.form}
              className="vf-setup-button is-primary disable-kb-shortcuts"
              onClick={next.onClick}
              disabled={next.disabled}
            >
              {next.label}
            </button>
          </footer>
        </section>
      </div>
      {foot}
    </div>
  );
};

SetupFrame.propTypes = {
  title: PropTypes.string.isRequired,
  // Step `at` of `of`; left out where there are no steps.
  at: PropTypes.number,
  of: PropTypes.number,
  back: PropTypes.shape({
    label: PropTypes.string.isRequired,
    onClick: PropTypes.func.isRequired,
  }).isRequired,
  // form: the id of the form this button sends; otherwise onClick.
  next: PropTypes.shape({
    label: PropTypes.string.isRequired,
    form: PropTypes.string,
    onClick: PropTypes.func,
    disabled: PropTypes.bool,
  }).isRequired,
  foot: PropTypes.node,
  children: PropTypes.node,
};

export default SetupFrame;
