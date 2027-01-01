import React from 'react';
import PropTypes from 'prop-types';

// Autopilot's icon: a five-bar sound wave. Uses currentColor so it follows the tab's text colour in every
// theme.
const AudioCaptureIcon = ({ size }) => (
  <svg
    className="audio-capture-icon"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M2 10v4M7 6v12M12 2v20M17 7v10M22 10v4" />
  </svg>
);

AudioCaptureIcon.propTypes = {
  size: PropTypes.number,
};

AudioCaptureIcon.defaultProps = {
  size: 18,
};

export default AudioCaptureIcon;
