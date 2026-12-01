"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Loader2 } from "lucide-react";
import { checkBotLogin, startBotLogin } from "@/app/actions/auth";

type T = { botButton: string; botWaiting: string; botOpen: string; botExpired: string; or: string };

/** Telegram vidjetiga zaxira: bot orqali kirish (telefon raqam va tasdiqlash xabarisiz). */
export function BotLogin({ next, t }: { next: string; t: T }) {
  const router = useRouter();
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "waiting" | "expired">("idle");

  useEffect(() => {
    if (state !== "waiting") return;
    const id = setInterval(async () => {
      const res = await checkBotLogin();
      if (res === "ok") {
        clearInterval(id);
        router.replace(next);
        router.refresh();
      } else if (res === "expired") {
        clearInterval(id);
        setState("expired");
      }
    }, 2000);
    return () => clearInterval(id);
  }, [state, next, router]);

  async function start() {
    // Oynani darhol ochamiz (popup bloklanmasin), manzilini keyin beramiz
    const win = window.open("about:blank", "_blank");
    const res = await startBotLogin();
    if (!res) {
      win?.close();
      return;
    }
    setUrl(res.url);
    setState("waiting");
    if (win) win.location.href = res.url;
  }

  return (
    <div className="space-y-3">
      <p className="text-center text-xs uppercase tracking-wide text-muted-foreground">{t.or}</p>
      <button
        type="button"
        onClick={start}
        disabled={state === "waiting"}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#229ED9] font-semibold text-white hover:bg-[#1c8cc2] disabled:opacity-70"
      >
        {state === "waiting" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Bot className="size-5" aria-hidden />}
        {t.botButton}
      </button>
      {state === "waiting" && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {t.botWaiting}{" "}
          {url && (
            <a href={url} target="_blank" rel="noopener" className="font-medium text-[#229ED9] hover:underline">
              {t.botOpen}
            </a>
          )}
        </p>
      )}
      {state === "expired" && <p className="text-center text-sm text-red-600">{t.botExpired}</p>}
    </div>
  );
}
