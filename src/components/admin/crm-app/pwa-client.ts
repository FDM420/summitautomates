"use client";

/**
 * Browser-side helpers for the installable CRM app: service-worker
 * registration, push subscription plumbing, and a tiny store that shares the
 * captured install prompt + server VAPID key between the layout-level
 * registrar and the "Alerts & app" buttons.
 */

export const SW_URL = "/crm-sw.js";
export const SW_SCOPE = "/admin/";
export const ALERTS_PREF_KEY = "summit.crm.alerts"; // "on" | "off"

export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let installEvent: InstallPromptEvent | null = null;
let vapidKey: string | null = null;
let version = 0;
const listeners = new Set<() => void>();
const emit = () => {
  version += 1;
  listeners.forEach((l) => l());
};

export const pwaStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getVersion: () => version,
  getInstallEvent: () => installEvent,
  setInstallEvent(e: InstallPromptEvent | null) {
    installEvent = e;
    emit();
  },
  getVapidKey: () => vapidKey,
  setVapidKey(k: string | null) {
    if (k === vapidKey) return;
    vapidKey = k;
    emit();
  },
};

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** True if the subscription was made with this server key (keys can rotate). */
export function subscriptionMatchesKey(sub: PushSubscription, key: string): boolean {
  const current = sub.options?.applicationServerKey;
  if (!current) return true; // browser doesn't expose it — assume fine
  const a = new Uint8Array(current);
  const b = urlBase64ToUint8Array(key);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export async function ensureRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  return existing ?? navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
}

export async function saveSubscription(sub: PushSubscription): Promise<void> {
  const res = await fetch("/api/admin/push/subscription", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sub.toJSON()),
  });
  if (!res.ok) throw new Error(`Couldn't save this device (${res.status})`);
}

export async function deleteSubscription(endpoint: string): Promise<void> {
  await fetch("/api/admin/push/subscription", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint }),
  }).catch(() => undefined);
}

export async function subscribeThisDevice(key: string): Promise<PushSubscription> {
  await ensureRegistration();
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(key),
  });
  await saveSubscription(sub);
  return sub;
}

export function readAlertsPref(): string | null {
  try {
    return localStorage.getItem(ALERTS_PREF_KEY);
  } catch {
    return null;
  }
}

export function writeAlertsPref(value: "on" | "off"): void {
  try {
    localStorage.setItem(ALERTS_PREF_KEY, value);
  } catch {
    /* private mode — fine */
  }
}
