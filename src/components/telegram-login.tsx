"use client";

import { useEffect, useRef } from "react";

/** Telegram Login Widget: skript o'zi turgan joyga tugma (iframe) qo'yadi. */
export function TelegramLogin({ bot, authUrl }: { bot: string; authUrl: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const s = document.createElement("script");
    s.src = "https://telegram.org/js/telegram-widget.js?22";
    s.async = true;
    s.dataset.telegramLogin = bot;
    s.dataset.size = "large";
    s.dataset.radius = "10";
    s.dataset.authUrl = new URL(authUrl, window.location.origin).toString();
    s.dataset.requestAccess = "write";
    el.replaceChildren(s);
    return () => el.replaceChildren();
  }, [bot, authUrl]);
  return <div ref={ref} className="flex min-h-12 justify-center" />;
}
