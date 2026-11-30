"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useOffline } from "next/offline";
import { WifiOff, X } from "lucide-react";

type PwaText = { offline: string; install: string; installButton: string; installIos: string; dismiss: string };

/** Service worker faqat production'da: dev'da eskirgan kesh chalg'itadi. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}

export function OfflineBanner({ text }: { text: string }) {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-foreground px-4 py-2 text-center text-sm text-background">
      <WifiOff className="size-4 shrink-0" aria-hidden />
      {text}
    </div>
  );
}

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "mosqism-install-dismissed";
const noop = () => () => {};

/** Android/Chrome: "O'rnatish" tugmasi (beforeinstallprompt). iOS Safari: qo'lda qo'shish yo'riqnomasi. */
export function InstallPrompt({ t }: { t: PwaText }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const isIos = useSyncExternalStore(
    noop,
    () => /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches,
    () => false,
  );

  useEffect(() => {
    // localStorage faqat brauzerda — mount'dan keyin o'qiymiz
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setDeferred(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || (!deferred && !isIos)) return null;

  const close = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <div className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border bg-background p-3 shadow-lg sm:bottom-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={40} height={40} className="size-10 shrink-0 rounded-lg" />
      <p className="min-w-0 flex-1 text-sm">{isIos && !deferred ? `${t.install} ${t.installIos}` : t.install}</p>
      {deferred && (
        <button
          type="button"
          className="shrink-0 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
          onClick={async () => {
            await deferred.prompt();
            await deferred.userChoice;
            setDeferred(null);
          }}
        >
          {t.installButton}
        </button>
      )}
      <button type="button" aria-label={t.dismiss} onClick={close} className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent">
        <X className="size-4" />
      </button>
    </div>
  );
}
