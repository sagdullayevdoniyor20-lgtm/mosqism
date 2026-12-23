import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/bot/api";
import { safeNext } from "@/lib/telegram";

/**
 * Google orqali kirish — OAuth 2.0 "authorization code" + PKCE, kutubxonasiz.
 * https://developers.google.com/identity/openid-connect/openid-connect#server-flow
 *
 * id_token to'g'ridan-to'g'ri Google token endpoint'idan (TLS orqali, client_secret bilan) olinadi,
 * shuning uchun imzosini alohida tekshirish shart emas — faqat iss/aud/exp/email_verified tekshiriladi.
 */

export const GOOGLE_COOKIE = "g_oauth";
export const GOOGLE_COOKIE_MAX_AGE = 10 * 60; // 10 daqiqa

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** Google Cloud Console → "Authorized redirect URIs" ga aynan shu manzil yoziladi. */
export const googleRedirectUri = () => `${siteUrl()}/api/auth/google/callback`;

/** Kirish boshlanganda cookie'da saqlanadigan ma'lumot (brauzerni callback bilan bog'laydi). */
export type GoogleOAuthState = { state: string; verifier: string; lang: "uz" | "ru"; next: string; link: boolean };

const b64url = (b: Buffer) => b.toString("base64url");

/** Google'ga yo'naltirish havolasi va cookie qiymati. */
export function createGoogleAuthRequest(opts: { lang: "uz" | "ru"; next: string; link: boolean }, clientId: string) {
  const data: GoogleOAuthState = {
    state: b64url(randomBytes(24)),
    verifier: b64url(randomBytes(48)), // PKCE: 64 belgi (43–128 oralig'ida)
    lang: opts.lang,
    next: safeNext(opts.next, `/${opts.lang}`),
    link: opts.link,
  };
  const challenge = b64url(createHash("sha256").update(data.verifier).digest());
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state: data.state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), cookie: b64url(Buffer.from(JSON.stringify(data))) };
}

/** Cookie qiymatini o'qish; buzilgan bo'lsa null. */
export function parseGoogleCookie(raw: string | undefined): GoogleOAuthState | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<GoogleOAuthState>;
    if (typeof d.state !== "string" || typeof d.verifier !== "string" || typeof d.next !== "string") return null;
    const lang = d.lang === "ru" ? "ru" : "uz";
    return { state: d.state, verifier: d.verifier, lang, next: safeNext(d.next, `/${lang}`), link: d.link === true };
  } catch {
    return null;
  }
}

/** Callback'dagi state cookie'dagisi bilan bir xilmi (CSRF himoyasi). */
export function stateMatches(given: string | null, expected: string) {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type GoogleProfile = { sub: string; email: string | null; name: string };

/** id_token ichidagi ma'lumotni tekshirish (imzo emas — yuqoridagi izohga qarang). */
export function readGoogleIdToken(idToken: string, clientId: string): GoogleProfile | null {
  const part = idToken.split(".")[1];
  if (!part) return null;
  let c: Record<string, unknown>;
  try {
    c = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!ISSUERS.includes(String(c.iss))) return null;
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(clientId)) return null;
  if (typeof c.exp !== "number" || c.exp < Date.now() / 1000) return null;
  if (typeof c.sub !== "string" || !c.sub) return null;
  const email = typeof c.email === "string" && (c.email_verified === true || c.email_verified === "true") ? c.email : null;
  const name = (typeof c.name === "string" && c.name.trim()) || email?.split("@")[0] || "Google foydalanuvchi";
  return { sub: c.sub, email, name };
}

/** code → token almashish va profilni qaytarish. Xatoda null. */
export async function exchangeGoogleCode(code: string, verifier: string): Promise<GoogleProfile | null> {
  const cfg = googleConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: googleRedirectUri(),
        grant_type: "authorization_code",
        code_verifier: verifier,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { id_token?: string; error?: string; error_description?: string };
    if (!res.ok || !data.id_token) {
      console.error(`[google] token: ${data.error ?? res.status} ${data.error_description ?? ""}`);
      return null;
    }
    return readGoogleIdToken(data.id_token, cfg.clientId);
  } catch (e) {
    console.error("[google] token:", e);
    return null;
  }
}
