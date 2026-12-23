import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { phoneCodes } from "@/phoneCodes/phoneCodes";

const twilio = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", twilio);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("PHONE_CODES", "twilio");
  vi.stubEnv("TWILIO_ACCOUNT_SID", "ACtest");
  vi.stubEnv("TWILIO_AUTH_TOKEN", "made-up");
  vi.stubEnv("TWILIO_VERIFY_SERVICE", "VAtest");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  twilio.mockReset();
});

const answers = (status: number, body: object = {}) =>
  twilio.mockResolvedValueOnce(Response.json(body, { status }));

it("asks Twilio to text a code in the shopper's language", async () => {
  answers(201, { status: "pending" });
  expect(await phoneCodes()!.send("951-555-0100", "es")).toBe(true);
  const [address, request] = twilio.mock.calls[0];
  expect(address).toBe("https://verify.twilio.com/v2/Services/VAtest/Verifications");
  expect(String(request?.body)).toBe("To=%2B19515550100&Channel=sms&Locale=es");
});

it("accepts only a code Twilio approves", async () => {
  answers(200, { status: "approved" });
  expect(await phoneCodes()!.check("951-555-0100", "123456")).toBe(true);
  answers(200, { status: "pending" });
  expect(await phoneCodes()!.check("951-555-0100", "123456")).toBe(false);
  answers(404);
  expect(await phoneCodes()!.check("951-555-0100", "123456")).toBe(false);
});

it("tells a number that cannot get texts from a fault of ours", async () => {
  answers(400, { code: 60205 });
  expect(await phoneCodes()!.send("951-555-0100", "en")).toBe(false);
  answers(401, { code: 20003 });
  await expect(phoneCodes()!.send("951-555-0100", "en")).rejects.toThrow();
  answers(500);
  await expect(phoneCodes()!.check("951-555-0100", "123456")).rejects.toThrow();
});
