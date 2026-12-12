"use client";

import { useEffect } from "react";
import {
  ensureRegistration,
  type InstallPromptEvent,
  pushSupported,
  pwaStore,
  readAlertsPref,
  saveSubscription,
  subscribeThisDevice,
  subscriptionMatchesKey,
} from "./pwa-client";

/**
 * Mounted once in the CRM shell. Registers the service worker, captures the
 * browser's install prompt for the "Install app" button, and keeps this
 * device's push subscription in sync with the server (re-saves it on every
 * open; re-subscribes if the server key rotated).
 */
export function PwaRegistrar({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  useEffect(() => {
    pwaStore.setVapidKey(vapidPublicKey);

    const onPrompt = (e: Event) => pwaStore.setInstallEvent(e as InstallPromptEvent);
    const onInstalled = () => pwaStore.setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    if ("serviceWorker" in navigator) {
      void (async () => {
        try {
          const reg = await ensureRegistration();
          if (!vapidPublicKey || !pushSupported() || Notification.permission !== "granted") return;
          const sub = await reg.pushManager.getSubscription();
          if (!sub) return; // alerts were never turned on (or turned off) here
          if (subscriptionMatchesKey(sub, vapidPublicKey)) {
            await saveSubscription(sub);
          } else if (readAlertsPref() !== "off") {
            await sub.unsubscribe();
            await subscribeThisDevice(vapidPublicKey);
          }
        } catch (error) {
          console.warn("[crm-app] service worker / alerts sync failed:", error);
        }
      })();
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [vapidPublicKey]);

  return null;
}
