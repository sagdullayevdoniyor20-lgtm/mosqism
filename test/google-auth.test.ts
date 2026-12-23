import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import {
  GOOGLE_COOKIE,
  createGoogleAuthRequest,
  googleRedirectUri,
  parseGoogleCookie,
  readGoogleIdToken,
} from "@/lib/google";
import { getSessionUserId } from "@/lib/session";
import { linkGoogle, linkTelegram, upsertGoogleUser, upsertTelegramUser } from "@/lib/users";
import { afterQueue, cookieJar, loginAs, newBuyer } from "./helpers";

// Route handler'lar uchun haqiqiy NextRequest/NextResponse kerak (setup.ts faqat connection/after'ni almashtiradi)
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  connection: async () => {},
  after: (fn: () => unknown) => void afterQueue.push(fn),
}));

const CLIENT_ID = "test-client.apps.googleusercontent.com";

function idToken(claims: Record<string, unknown>) {
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${enc({ alg: "RS256" })}.${enc({
    iss: "https://accounts.google.com",
    aud: CLIENT_ID,
    exp: Math.floor(Date.now() / 1000) + 3600,
    email_verified: true,
    ...claims,
  })}.sig`;
}

/** Google token endpoint'ini soxtalashtirish. */
function mockGoogleToken(claims: Record<string, unknown>, ok = true) {
  const calls: URLSearchParams[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: { body: URLSearchParams }) => {
    calls.push(new URLSearchParams(init.body));
    return new Response(JSON.stringify(ok ? { id_token: idToken(claims) } : { error: "invalid_grant" }), { status: ok ? 200 : 400 });
  });
  return calls;
}

beforeEach(() => {
  cookieJar.clear();
  vi.stubEnv("GOOGLE_CLIENT_ID", CLIENT_ID);
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-secret");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://mosqism.test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Google: havola va id_token", () => {
  it("havola: PKCE S256, state, to'g'ri redirect_uri; cookie qaytadan o'qiladi", () => {
    const { url, cookie } = createGoogleAuthRequest({ lang: "ru", next: "/ru/savat", link: false }, CLIENT_ID);
    const u = new URL(url);
    expect(u.origin + u.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(u.searchParams.get("redirect_uri")).toBe("https://mosqism.test/api/auth/google/callback");
    expect(googleRedirectUri()).toBe("https://mosqism.test/api/auth/google/callback");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("scope")).toBe("openid email profile");
    const saved = parseGoogleCookie(cookie)!;
    expect(saved).toMatchObject({ lang: "ru", next: "/ru/savat", link: false });
    expect(u.searchParams.get("state")).toBe(saved.state);
  });

  it("tashqi next qabul qilinmaydi (open redirect)", () => {
    const { cookie } = createGoogleAuthRequest({ lang: "uz", next: "//evil.com", link: false }, CLIENT_ID);
    expect(parseGoogleCookie(cookie)!.next).toBe("/uz");
    expect(parseGoogleCookie("buzilgan")).toBeNull();
  });

  it("id_token: aud, iss, exp tekshiriladi; tasdiqlanmagan email olinmaydi", () => {
    expect(readGoogleIdToken(idToken({ sub: "1", email: "a@b.uz", name: "Ali" }), CLIENT_ID)).toEqual({ sub: "1", email: "a@b.uz", name: "Ali" });
    expect(readGoogleIdToken(idToken({ sub: "1", aud: "boshqa" }), CLIENT_ID)).toBeNull();
    expect(readGoogleIdToken(idToken({ sub: "1", iss: "https://evil.com" }), CLIENT_ID)).toBeNull();
    expect(readGoogleIdToken(idToken({ sub: "1", exp: 1 }), CLIENT_ID)).toBeNull();
    expect(readGoogleIdToken(idToken({ sub: "1", email: "a@b.uz", email_verified: false }), CLIENT_ID)?.email).toBeNull();
  });
});

describe("Google: foydalanuvchilar va ulash", () => {
  it("upsert: bir xil sub — bitta foydalanuvchi", async () => {
    const a = await upsertGoogleUser({ sub: "g-upsert", email: "x@y.uz", name: "X" });
    const b = await upsertGoogleUser({ sub: "g-upsert", email: "x2@y.uz", name: "X" });
    expect(b).toBe(a);
    const [u] = await db.select().from(s.users).where(eq(s.users.id, a));
    expect(u).toMatchObject({ googleSub: "g-upsert", email: "x2@y.uz", telegramId: null, role: "buyer" });
  });

  it("Telegram foydalanuvchisiga Google ulanadi; boshqasida bo'lsa — taken, birlashtirilmaydi", async () => {
    const tgUser = await upsertTelegramUser({ id: 777001, first_name: "Tg" });
    expect(await linkGoogle(tgUser, { sub: "g-link", email: null })).toBe("ok");
    const [u] = await db.select().from(s.users).where(eq(s.users.id, tgUser));
    expect(u).toMatchObject({ telegramId: 777001, googleSub: "g-link" });

    const other = await newBuyer();
    expect(await linkGoogle(other, { sub: "g-link", email: null })).toBe("taken");
    expect(await linkTelegram(other, { id: 777001 })).toBe("taken");
    expect(await linkGoogle(tgUser, { sub: "g-link", email: null })).toBe("ok"); // o'ziga qayta — muammo yo'q
  });
});

describe("Google: route'lar", () => {
  async function start(query: string) {
    const { GET } = await import("@/app/api/auth/google/route");
    const { NextRequest } = await import("next/server");
    const res = await GET(new NextRequest(`https://mosqism.test/api/auth/google?${query}`));
    return { res, saved: parseGoogleCookie(cookieJar.get(GOOGLE_COOKIE))! };
  }
  async function callback(query: string) {
    const { GET } = await import("@/app/api/auth/google/callback/route");
    const { NextRequest } = await import("next/server");
    const res = await GET(new NextRequest(`https://mosqism.test/api/auth/google/callback?${query}`));
    return new URL(res.headers.get("location")!).pathname + new URL(res.headers.get("location")!).search;
  }

  it("to'liq kirish: start → callback → sessiya ochiladi, next'ga qaytadi", async () => {
    const { res, saved } = await start("lang=uz&next=%2Fuz%2Fsavat");
    expect(res.headers.get("location")).toContain("accounts.google.com");
    const calls = mockGoogleToken({ sub: "g-flow", email: "flow@test.uz", name: "Flow" });

    expect(await callback(`code=abc&state=${saved.state}`)).toBe("/uz/savat");
    expect(calls[0].get("code_verifier")).toBe(saved.verifier);
    expect(calls[0].get("redirect_uri")).toBe("https://mosqism.test/api/auth/google/callback");
    const [u] = await db.select().from(s.users).where(eq(s.users.googleSub, "g-flow"));
    expect(await getSessionUserId()).toBe(u.id);
    expect(cookieJar.get(GOOGLE_COOKIE)).toBe(""); // bir martalik
  });

  it("soxta state, bekor qilish yoki cookie yo'qligi — sessiyasiz xato", async () => {
    const { saved } = await start("lang=ru");
    mockGoogleToken({ sub: "g-bad" });
    expect(await callback(`code=abc&state=${saved.state}x`)).toBe("/ru/kirish?error=google");
    expect(await callback(`code=abc&state=${saved.state}`)).toBe("/uz/kirish?error=google"); // cookie ishlatib bo'lingan
    await start("lang=uz");
    expect(await callback("error=access_denied")).toBe("/uz/kirish?error=google");
    expect(await getSessionUserId()).toBeNull();
  });

  it("token almashish xatosi — kirilmaydi", async () => {
    const { saved } = await start("lang=uz");
    mockGoogleToken({}, false);
    expect(await callback(`code=abc&state=${saved.state}`)).toBe("/uz/kirish?error=google");
    expect(await getSessionUserId()).toBeNull();
  });

  it("ulash: kirgan foydalanuvchi o'z hisobiga Google qo'shadi, sessiya o'zgarmaydi", async () => {
    const me = await upsertTelegramUser({ id: 777002, first_name: "Men" });
    await loginAs(me);
    const { saved } = await start("lang=uz&link=1&next=%2Fuz%2Fkirish%3Flink%3D1");
    mockGoogleToken({ sub: "g-mine" });
    expect(await callback(`code=abc&state=${saved.state}`)).toBe("/uz/kirish?link=1");
    expect(await getSessionUserId()).toBe(me);
    const [u] = await db.select().from(s.users).where(eq(s.users.id, me));
    expect(u.googleSub).toBe("g-mine");
  });

  it("ulash: Google boshqa hisobda — google_taken", async () => {
    await upsertGoogleUser({ sub: "g-busy", email: null, name: "Band" });
    const me = await newBuyer();
    await loginAs(me);
    const { saved } = await start("lang=uz&link=1");
    mockGoogleToken({ sub: "g-busy" });
    expect(await callback(`code=abc&state=${saved.state}`)).toBe("/uz/kirish?link=1&error=google_taken");
    expect(await getSessionUserId()).toBe(me);
  });

  it("kalitlar yo'q bo'lsa — kirish sahifasiga xato bilan", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    const { GET } = await import("@/app/api/auth/google/route");
    const { NextRequest } = await import("next/server");
    const res = await GET(new NextRequest("https://mosqism.test/api/auth/google?lang=uz"));
    expect(new URL(res.headers.get("location")!).search).toBe("?error=google");
  });
});
