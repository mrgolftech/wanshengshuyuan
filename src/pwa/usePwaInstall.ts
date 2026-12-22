import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let pwaInitialized = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    nav.standalone === true
  );
}

export function initPwa(): void {
  if (pwaInitialized || typeof window === 'undefined') return;
  pwaInitialized = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });

  if ('serviceWorker' in navigator && (window.isSecureContext || window.location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
        // Ignore SW registration failure on unsupported environments
      });
    });
  }
}

export type PwaPlatform = 'ios' | 'android' | 'desktop';

function detectPlatform(): PwaPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export function usePwaInstall() {
  const [standalone, setStandalone] = useState<boolean>(detectStandalone);
  const [canPrompt, setCanPrompt] = useState<boolean>(Boolean(deferredPrompt));
  const [installing, setInstalling] = useState(false);
  const [installedJustNow, setInstalledJustNow] = useState(false);
  const platform = detectPlatform();

  useEffect(() => {
    initPwa();
    const sync = () => {
      setCanPrompt(Boolean(deferredPrompt));
      setStandalone(detectStandalone());
    };
    listeners.add(sync);

    const mq = window.matchMedia?.('(display-mode: standalone)');
    mq?.addEventListener?.('change', sync);
    sync();

    return () => {
      listeners.delete(sync);
      mq?.removeEventListener?.('change', sync);
    };
  }, []);

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPrompt = null;
        setInstalledJustNow(true);
        notify();
      }
      return choice.outcome;
    } finally {
      setInstalling(false);
    }
  };

  return {
    standalone,
    canPrompt,
    installing,
    installedJustNow,
    platform,
    promptInstall,
  };
}
