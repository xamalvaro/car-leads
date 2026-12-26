import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

it("keeps everyone out while there is no password", () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SITE_PASSWORD", "");
  const headers = { authorization: `Basic ${Buffer.from("x:").toString("base64")}` };
  expect(proxy(new NextRequest("https://example.com/en", { headers })).status).toBe(503);
  vi.unstubAllEnvs();
});

it.each([
  ["/login?from=ad", "/es/login?from=ad"],
  ["/dealer/sign-in", "/es/dealer/sign-in"],
  // Nothing to add: the first page picks by itself, and these are files or in a language.
  ["/", null],
  ["/en/login", null],
  ["/favicon.ico", null],
  ["/_next/static/any", null],
])("sends %s, once open, to %s", (path, page) => {
  vi.stubEnv("SITE_OPEN", "on");
  const headers = { "accept-language": "es-MX" };
  const answer = proxy(new NextRequest(`https://example.com${path}`, { headers }));
  expect(answer.headers.get("location")).toBe(page && `https://example.com${page}`);
  vi.unstubAllEnvs();
});
