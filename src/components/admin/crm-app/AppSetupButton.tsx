"use client";

import { Bell, BellOff, BellRing, Download, Smartphone, X } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  deleteSubscription,
  isIos,
  isStandalone,
  pushSupported,
  pwaStore,
  SW_SCOPE,
  subscribeThisDevice,
  writeAlertsPref,
} from "./pwa-client";

type AlertState =
  | "loading"
  | "on"
  | "off"
  | "denied"
  | "ios-install-first"
  | "unsupported"
  | "no-server-key";

async function readAlertState(key: string | null): Promise<AlertState> {
  if (!pushSupported()) return isIos() && !isStandalone() ? "ios-install-first" : "unsupported";
  if (!key) return "no-server-key";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}

async function sendTest(): Promise<string> {
  const res = await fetch("/api/admin/push/test", { method: "POST" });
  const data = (await res.json().catch(() => ({}))) as { sent?: number; error?: string };
  if (!res.ok) return data.error ?? `Test failed (${res.status}).`;
  return data.sent
    ? "Test alert sent. It should pop up on this device in a few seconds."
    : "Saved, but the test didn't reach this device. Try turning alerts off and on again.";
}

/**
 * "Alerts & app" control for the CRM shell: a bell that opens a panel to turn
 * on WhatsApp message/call alerts for this device and install the CRM as an
 * app. Shows a dot while alerts are off on this device.
 */
export function AppSetupButton({ variant }: { variant: "icon" | "row" | "bar" }) {
  useSyncExternalStore(pwaStore.subscribe, pwaStore.getVersion, () => 0);
  const vapidKey = pwaStore.getVapidKey();
  const installEvent = pwaStore.getInstallEvent();

  const [open, setOpen] = useState(false);
  const [state, setState] = useState<AlertState>("loading");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);

  const refresh = useCallback(async () => {
    setStandalone(isStandalone());
    setIos(isIos());
    try {
      setState(await readAlertState(pwaStore.getVapidKey()));
    } catch {
      setState("off");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, vapidKey]);

  useEffect(() => {
    if (!open) return;
    void refresh();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, refresh]);

  const enable = async () => {
    if (!vapidKey) return;
    setBusy(true);
    setNote(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        setNote("Alerts need notification permission. Tap the button again and choose Allow.");
        return;
      }
      await subscribeThisDevice(vapidKey);
      writeAlertsPref("on");
      setState("on");
      setNote(await sendTest());
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Couldn't turn on alerts.");
      void refresh();
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setNote(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await deleteSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      writeAlertsPref("off");
      setState("off");
      setNote("Alerts are off for this device.");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setNote(null);
    try {
      setNote(await sendTest());
    } finally {
      setBusy(false);
    }
  };

  const install = async () => {
    const ev = pwaStore.getInstallEvent();
    if (!ev) return;
    try {
      await ev.prompt();
      const choice = await ev.userChoice;
      if (choice.outcome === "accepted") setNote("Installed. Open Summit CRM from your home screen or app list.");
    } catch {
      setNote("Use your browser menu and choose Install app.");
    } finally {
      pwaStore.setInstallEvent(null);
    }
  };

  const needsAttention = state === "off" || state === "ios-install-first";
  const BellIcon = state === "on" ? BellRing : state === "denied" ? BellOff : Bell;

  const trigger =
    variant === "row" ? (
      <button
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
        onClick={() => setOpen(true)}
        type="button"
      >
        <span className="relative">
          <BellIcon className="h-5 w-5" />
          {needsAttention ? <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400" /> : null}
        </span>
        Alerts &amp; app
      </button>
    ) : (
      <button
        aria-label="Alerts and app"
        className={`relative grid place-items-center rounded-lg text-slate-300 transition hover:bg-white/5 hover:text-white ${
          variant === "bar" ? "h-10 w-10 border border-white/10" : "h-10 w-10"
        }`}
        onClick={() => setOpen(true)}
        title="Alerts & app"
        type="button"
      >
        <BellIcon className="h-5 w-5" />
        {needsAttention ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-400" /> : null}
      </button>
    );

  const alertRow = (() => {
    const btn = "rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-50";
    switch (state) {
      case "loading":
        return <p className="text-sm text-slate-400">Checking this device…</p>;
      case "on":
        return (
          <>
            <p className="text-sm text-emerald-300">On for this device.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={`${btn} bg-white/10 text-white hover:bg-white/15`} disabled={busy} onClick={test} type="button">
                Send test alert
              </button>
              <button className={`${btn} text-slate-400 hover:text-white`} disabled={busy} onClick={disable} type="button">
                Turn off
              </button>
            </div>
          </>
        );
      case "off":
        return (
          <>
            <p className="text-sm text-slate-300">Get a notification the moment a customer messages or calls.</p>
            <button
              className={`${btn} mt-3 bg-amber-300 text-slate-950 hover:bg-amber-200`}
              disabled={busy}
              onClick={enable}
              type="button"
            >
              {busy ? "Turning on…" : "Turn on alerts"}
            </button>
          </>
        );
      case "denied":
        return (
          <p className="text-sm text-slate-300">
            Notifications are blocked for this site. Allow them in your browser&apos;s site settings
            (the lock icon next to the address), then reopen this panel.
          </p>
        );
      case "ios-install-first":
        return (
          <p className="text-sm text-slate-300">
            On iPhone, alerts work once the CRM is on your home screen. Follow the install steps
            below, open Summit CRM from the home screen, then turn alerts on here.
          </p>
        );
      case "no-server-key":
        return <p className="text-sm text-slate-300">Alerts aren&apos;t configured on the server yet.</p>;
      default:
        return (
          <p className="text-sm text-slate-300">
            This browser can&apos;t receive alerts. Use Chrome, Edge or Safari (iOS 16.4+).
          </p>
        );
    }
  })();

  const installRow = standalone ? (
    <p className="text-sm text-emerald-300">You&apos;re using the installed app.</p>
  ) : installEvent ? (
    <>
      <p className="text-sm text-slate-300">Add Summit CRM to this device. It opens full-screen, straight to the inbox.</p>
      <button
        className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/15"
        onClick={install}
        type="button"
      >
        <Download className="h-4 w-4" /> Install app
      </button>
    </>
  ) : ios ? (
    <p className="text-sm text-slate-300">
      In Safari, tap the <strong>Share</strong> button, then <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
    </p>
  ) : (
    <p className="text-sm text-slate-300">
      Open your browser menu (⋮) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
    </p>
  );

  const panel = open ? (
    <div aria-modal="true" className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog">
      <button aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} type="button" />
      <div className="relative m-0 w-full max-w-md rounded-t-2xl border border-white/10 bg-[#0f1320] p-5 text-slate-100 shadow-2xl sm:m-4 sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Summit CRM app</h2>
            <p className="mt-1 text-sm text-slate-400">Alerts and install for this device only.</p>
          </div>
          <button
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"
            onClick={() => setOpen(false)}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <section className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <BellIcon className="h-4 w-4 text-amber-300" /> WhatsApp alerts
          </h3>
          {alertRow}
        </section>

        <section className="mt-3 rounded-xl border border-white/8 bg-white/[0.02] p-4">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Smartphone className="h-4 w-4 text-amber-300" /> Install on this device
          </h3>
          {installRow}
        </section>

        {note ? (
          <p aria-live="polite" className="mt-3 text-sm text-amber-200">
            {note}
          </p>
        ) : null}
      </div>
    </div>
  ) : null;

  return (
    <>
      {trigger}
      {panel && typeof document !== "undefined" ? createPortal(panel, document.body) : null}
    </>
  );
}
