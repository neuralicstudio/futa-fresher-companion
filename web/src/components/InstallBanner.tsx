// iOS Safari has no beforeinstallprompt, so the only way to get the app onto the home
// screen is to tell the user about the Share button. Show it once, then remember.
import { useState } from 'react';

const DISMISSED = 'futa_install_dismissed';

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const iPhoneOrIpad = /iPad|iPhone|iPod/.test(ua);
  // iPadOS 13+ reports as Mac; touch points tell it apart.
  const iPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const iOS = iPhoneOrIpad || iPadOs;
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return iOS && safari;
}

function alreadyInstalled(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

export default function InstallBanner() {
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISSED) === '1',
  );

  if (dismissed || !isIosSafari() || alreadyInstalled()) return null;

  const close = () => {
    localStorage.setItem(DISMISSED, '1');
    setDismissed(true);
  };

  return (
    <div className="install" role="note">
      <div className="install__text">
        <strong>Add to your home screen</strong>
        <p className="muted">
          Tap Share{' '}
          <svg
            className="icon icon--inline"
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 15V3m0 0L8 7m4-4 4 4M5 12v8h14v-8" />
          </svg>{' '}
          then “Add to Home Screen” to open FUTA Companion like an app, even without data.
        </p>
      </div>
      <button type="button" className="install__close" onClick={close} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}