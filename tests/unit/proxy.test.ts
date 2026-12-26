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
