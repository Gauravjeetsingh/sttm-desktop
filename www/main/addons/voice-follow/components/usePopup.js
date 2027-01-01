// What Autopilot's pop-ups share (MixerGuide.jsx, ConnectGuide.jsx): while one is open it has the keyboard.
import { useEffect, useRef } from 'react';

/**
 * @param {object} cardRef The pop-up's own element, which can take the focus (tabIndex -1)
 * @param {Function} onClose Esc was pressed
 */
const usePopup = (cardRef, onClose) => {
  // Closing gives the keyboard back to the button that opened it.
  useEffect(() => {
    const opener = document.activeElement;
    if (cardRef.current) cardRef.current.focus();
    return () => {
      if (opener && opener.isConnected && opener.focus) opener.focus();
    };
  }, []);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    // Esc closes it, Tab stays inside, nothing reaches the slides.
    const onKey = (e) => {
      const card = cardRef.current;
      if (!card) return;
      e.stopPropagation();
      if (e.key === 'Tab') {
        const items = [...card.querySelectorAll('button, a[href], select')];
        const i = items.indexOf(document.activeElement);
        let next = e.shiftKey ? i - 1 : i + 1;
        if (i < 0) next = e.shiftKey ? items.length - 1 : 0;
        e.preventDefault();
        items[(next + items.length) % items.length].focus();
        return;
      }
      if (!card.contains(document.activeElement)) {
        e.preventDefault();
        card.focus();
      }
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);
};

export default usePopup;
