import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isOn } from "@/database/settings";
import { isLanguage, preferredLanguage } from "@/language/language";

// No matcher, so nothing is left out: not a page, a form or a file.

/** Keeps a hosted site behind a password until SITE_OPEN says that everyone may come in. */
export function proxy(request: NextRequest) {
  if (isOn("SITE_OPEN") || process.env.NODE_ENV === "development") {
    return addLanguage(request) ?? NextResponse.next();
  }

  const password = process.env.SITE_PASSWORD;
  // Forgetting the password keeps everyone out, instead of letting everyone in.
  if (!password) return new Response("This site is not open yet.", { status: 503, headers: CLOSED });
  if (!same(typedPassword(request), password)) {
    return new Response("This site is not open yet.", {
      status: 401,
      headers: { ...CLOSED, "WWW-Authenticate": 'Basic realm="Test site", charset="UTF-8"' },
    });
  }
  return addLanguage(request) ?? NextResponse.next({ headers: CLOSED });
}

/**
 * Sends an address without a language, such as "/login" or "/admin", to the same one in
 * the browser's language. If there is no such page, the site says so in that language.
 */
function addLanguage({ method, nextUrl, headers }: NextRequest): Response | null {
  const { pathname } = nextUrl;
  const [, first] = pathname.split("/");
  const isPage = first !== "" && !first.startsWith("_") && !pathname.includes(".");
  if (!isPage || isLanguage(first) || method !== "GET") return null;
  const page = nextUrl.clone();
  page.pathname = `/${preferredLanguage(headers.get("accept-language"))}${pathname}`;
  return NextResponse.redirect(page, { headers: { ...CLOSED, Vary: "Accept-Language" } });
}

/** Otherwise the host could keep a page and show it to someone without the password. */
const CLOSED = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

/** From the browser's own sign-in box. Any user name will do. */
function typedPassword(request: NextRequest): string {
  const [way, typed = ""] = (request.headers.get("authorization") ?? "").split(" ");
  if (way.toLowerCase() !== "basic") return "";
  const nameAndPassword = Buffer.from(typed, "base64").toString();
  return nameAndPassword.slice(nameAndPassword.indexOf(":") + 1);
}

/** Compares hashes, which take equally long whatever was typed. */
function same(typed: string, password: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(typed), hash(password));
}
