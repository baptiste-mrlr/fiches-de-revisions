import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const BANNER_DISMISSED_KEY = 'revisel3_pwa_banner_dismissed_v1';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function detectIos(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isAppleMobile = /iphone|ipad|ipod/i.test(ua);
  const isIpadOs =
    /macintosh/i.test(ua) &&
    typeof window.navigator.maxTouchPoints === 'number' &&
    window.navigator.maxTouchPoints > 1;
  return isAppleMobile || isIpadOs;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());
  const [isIos] = useState<boolean>(() => detectIos());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [offlineCacheReady, setOfflineCacheReady] = useState<boolean>(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = () => setIsStandalone(detectStandalone());

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    media.addEventListener('change', onDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      media.removeEventListener('change', onDisplayChange);
    };
  }, []);

  useEffect(() => {
    let active = true;
    let lastUpdateCheck = Date.now();
    let swRegistration: ServiceWorkerRegistration | null = null;

    async function inspectOfflineAndSw() {
      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          const keys = await window.caches.keys();
          if (active && keys.some((k) => k.startsWith('revisel3-mdo-'))) {
            setOfflineCacheReady(true);
          }
        } catch {
          // Ignore caches access errors
        }
      }

      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          if (!reg || !active) return;
          swRegistration = reg;
          if (reg.waiting) {
            setWaitingWorker(reg.waiting);
          }
          if (reg.active) {
            setOfflineCacheReady(true);
          }
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                setWaitingWorker(installing);
              } else if (installing.state === 'activated') {
                setOfflineCacheReady(true);
              }
            });
          });
        } catch {
          // Ignore SW errors
        }
      }
    }

    void inspectOfflineAndSw();

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (!swRegistration) return;
      const now = Date.now();
      if (now - lastUpdateCheck < 5 * 60 * 1000) return;
      lastUpdateCheck = now;
      void swRegistration.update().catch(() => {
        // Ignore network errors during background update check
      });
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    }

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
    };
  }, []);

  const promptNativeInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const applyAppUpdate = useCallback(() => {
    if (!waitingWorker) return;
    setIsUpdating(true);
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    // Safety net for iOS Safari PWA if controllerchange is delayed
    window.setTimeout(() => {
      window.location.reload();
    }, 3500);
  }, [waitingWorker]);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      localStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    canPromptInstall: Boolean(deferredPrompt),
    isStandalone,
    isIos,
    isOnline,
    offlineCacheReady,
    updateAvailable: Boolean(waitingWorker),
    isUpdating,
    bannerDismissed,
    promptNativeInstall,
    applyAppUpdate,
    dismissBanner,
  };
}
