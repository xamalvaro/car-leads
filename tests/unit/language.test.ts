import { describe, expect, it } from "vitest";
import { preferredLanguage } from "@/language/language";

describe("preferredLanguage", () => {
  it.each([
    ["es-MX,es;q=0.9,en;q=0.8", "es"],
    ["en-US,en;q=0.9,es;q=0.8", "en"],
    ["en;q=0.5, es;q=0.9", "es"],
    ["fr-FR,fr;q=0.9,es;q=0.4", "es"],
    ["ES", "es"],
    ["es;q=0,en;q=0.1", "en"],
    ["fr", "en"],
    ["*", "en"],
    ["", "en"],
    [null, "en"],
  ])("reads %j as %s", (header, language) => {
    expect(preferredLanguage(header)).toBe(language);
  });
});
