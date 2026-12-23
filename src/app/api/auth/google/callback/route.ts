import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { GOOGLE_COOKIE, exchangeGoogleCode, parseGoogleCookie, stateMatches } from "@/lib/google";
import { createSession, getSessionUserId } from "@/lib/session";
import { linkGoogle, upsertGoogleUser } from "@/lib/users";

/**
 * Google shu yerga qaytaradi: ?code=…&state=… (yoki ?error=access_denied).
 * Google Cloud Console → Authorized redirect URIs: <sayt>/api/auth/google/callback
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const store = await cookies();
  const saved = parseGoogleCookie(store.get(GOOGLE_COOKIE)?.value);
  store.set(GOOGLE_COOKIE, "", { path: "/api/auth/google", maxAge: 0 }); // bir martalik: darhol o'chiriladi

  const lang = saved?.lang ?? "uz";
  const back = (error: string) =>
    NextResponse.redirect(new URL(`/${lang}/kirish?${saved?.link ? "link=1&" : ""}error=${error}`, request.url));

  if (!saved || params.get("error") || !stateMatches(params.get("state"), saved.state)) return back("google");
  const code = params.get("code");
  if (!code) return back("google");

  const profile = await exchangeGoogleCode(code, saved.verifier);
  if (!profile) return back("google");

  const current = await getSessionUserId();
  if (saved.link && current) {
    // Kirgan foydalanuvchi o'z hisobiga Google'ni ulayapti
    if ((await linkGoogle(current, profile)) === "taken") return back("google_taken");
    return NextResponse.redirect(new URL(saved.next, request.url));
  }

  const userId = await upsertGoogleUser(profile);
  await createSession(userId);
  return NextResponse.redirect(new URL(saved.next, request.url));
}
