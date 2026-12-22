import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());
const detectStandalone = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: minimal-ui)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

export function initPwa(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e as BeforeInstallPromptEvent; notify(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; notify(); });
  if ('serviceWorker' in navigator && (window.isSecureContext || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {}); });
  }
}

export type PwaPlatform = 'ios' | 'android' | 'desktop';
const detectPlatform = (): PwaPlatform => {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/i.test(ua) ? 'android' : 'desktop';
};

export function usePwaInstall() {
  const [standalone, setStandalone] = useState(detectStandalone);
  const [canPrompt, setCanPrompt] = useState(Boolean(deferredPrompt));
  const [installing, setInstalling] = useState(false);
  const [installedJustNow, setInstalledJustNow] = useState(false);
  const platform = detectPlatform();

  useEffect(() => {
    initPwa();
    const sync = () => { setCanPrompt(Boolean(deferredPrompt)); setStandalone(detectStandalone()); };
    listeners.add(sync);
    const mq = window.matchMedia?.('(display-mode: standalone)');
    mq?.addEventListener?.('change', sync);
    sync();
    return () => { listeners.delete(sync); mq?.removeEventListener?.('change', sync); };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return 'unavailable' as const;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') { deferredPrompt = null; setInstalledJustNow(true); notify(); }
      return outcome;
    } finally { setInstalling(false); }
  };

  return { standalone, canPrompt, installing, installedJustNow, platform, promptInstall };
}
