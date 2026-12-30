import { useEffect, useRef, useState } from 'react';

type SplashScreenProps = {
  onFinished: () => void;
};

const SPLASH_DURATION_MS = 5_000;
const SPLASH_FADE_DURATION_MS = 320;

export default function SplashScreen({ onFinished }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    const exitTimer = window.setTimeout(
      () => setExiting(true),
      SPLASH_DURATION_MS - SPLASH_FADE_DURATION_MS,
    );
    const finishTimer = window.setTimeout(
      () => onFinishedRef.current(),
      SPLASH_DURATION_MS,
    );
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
    };
  }, []);

  return (
    <div
      className={`splashScreen${exiting ? ' splashScreen--exiting' : ''}`}
      role="status"
      aria-label="Loading Borex"
    >
      <div className="splashGlow" aria-hidden="true" />
      <img
        className="splashLogo"
        src="/borex-Asset1.png"
        alt="Borex"
      />
      <div className="splashLoader" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
