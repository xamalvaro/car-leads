import type { NextRequest } from "next/server";
import { preferredLanguage } from "@/language/language";

/** Sends "/" to the browser's language, keeping the ad details in the address. */
export function GET(request: NextRequest) {
  const language = preferredLanguage(request.headers.get("accept-language"));
  return new Response(null, {
    status: 307,
    headers: {
      Location: `/${language}${request.nextUrl.search}`,
      Vary: "Accept-Language",
    },
  });
}
