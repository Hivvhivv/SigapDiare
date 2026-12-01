"use client";

import { BellOff, BellRing, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PUSH_COPY } from "@/content/copy/reminder";
import { removePushSubscription, savePushSubscription, sendTestNotification } from "@/server/actions/push";

type Status = "checking" | "unsupported" | "ios-install" | "denied" | "off" | "on";

function base64UrlToBytes(value: string) {
  const base64 = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function detectStatus(): Status {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  if (isIOS && !standalone) return "ios-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "off";
}

/** Tombol langganan web push untuk pengingat (REMIND-04). */
export function PushToggle({ publicKey }: { publicKey: string }) {
  const [status, setStatus] = useState<Status>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "success" | "danger" } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const update = (next: Status) => {
      if (!cancelled) setStatus(next);
    };
    void (async () => {
      const initial = detectStatus();
      if (initial !== "off") return update(initial);
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) return update("off");
        // Perangkat yang sama bisa dipakai akun lain sebelumnya: kaitkan ulang ke akun yang sedang masuk.
        await savePushSubscription(subscription.toJSON());
        update("on");
      } catch {
        update("unsupported");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(publicKey),
      });
      const result = await savePushSubscription(subscription.toJSON());
      if (!result.ok) {
        await subscription.unsubscribe();
        setMessage({ text: PUSH_COPY.failed, tone: "danger" });
        return;
      }
      setStatus("on");
    } catch {
      setMessage({ text: PUSH_COPY.failed, tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage(null);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await removePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setStatus("off");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    const result = await sendTestNotification();
    setMessage(result.limited ? { text: PUSH_COPY.testLimited, tone: "danger" } : { text: PUSH_COPY.testSent, tone: "success" });
    setBusy(false);
  }

  if (status === "checking") return null;

  return (
    <section aria-labelledby="push-title" className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5">
      <h2 id="push-title" className="flex items-center gap-2 text-h3 font-bold">
        {status === "on" ? <BellRing aria-hidden className="size-6 text-primary-600" /> : <BellOff aria-hidden className="size-6 text-on-surface-variant" />}
        {PUSH_COPY.title}
      </h2>
      {status === "unsupported" && <p className="text-body text-on-surface-variant">{PUSH_COPY.unsupported}</p>}
      {status === "ios-install" && <Callout variant="info">{PUSH_COPY.iosInstall}</Callout>}
      {status === "denied" && <Callout variant="warning">{PUSH_COPY.denied}</Callout>}
      {status === "off" && (
        <>
          <p className="text-body text-on-surface-variant">{PUSH_COPY.off}</p>
          <Button type="button" onClick={enable} disabled={busy} className="w-full sm:w-fit">
            <BellRing aria-hidden className="size-5" />
            {PUSH_COPY.enable}
          </Button>
        </>
      )}
      {status === "on" && (
        <>
          <p className="text-body text-on-surface-variant">{PUSH_COPY.on}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="tonal" size="sm" onClick={test} disabled={busy}>
              <Send aria-hidden className="size-4" />
              {PUSH_COPY.test}
            </Button>
            <Button type="button" variant="text" size="sm" onClick={disable} disabled={busy}>
              {PUSH_COPY.disable}
            </Button>
          </div>
        </>
      )}
      {message && <Callout variant={message.tone}>{message.text}</Callout>}
    </section>
  );
}
