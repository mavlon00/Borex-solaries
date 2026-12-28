import { useEffect, useRef, useState } from 'react';

type SplashScreenProps = {
  onFinished: () => void;
};

export default function SplashScreen({ onFinished }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const logoRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let active = true;

    const waitForLogo = () => {
      const logo = logoRef.current;
      if (!logo) return Promise.resolve();
      if (logo.complete) return Promise.resolve();

      return new Promise<void>((resolve) => {
        logo.addEventListener('load', () => resolve(), { once: true });
        logo.addEventListener('error', () => resolve(), { once: true });
      });
    };

    const waitForReady = async () => {
      await Promise.all([
        waitForLogo(),
        document.fonts?.ready ?? Promise.resolve(),
      ]);

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });

      if (active) setExiting(true);
    };

    void waitForReady();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div
      className={`splashScreen${exiting ? ' splashScreen--exiting' : ''}`}
      role="status"
      aria-label="Loading Borex Solaris"
      onTransitionEnd={onFinished}
    >
      <div className="splashGlow" aria-hidden="true" />
      <img
        ref={logoRef}
        className="splashLogo"
        src="/borex-Asset1.png"
        alt="Borex Solaris"
      />
      <div className="splashLoader" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
