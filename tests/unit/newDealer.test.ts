import { describe, expect, it } from "vitest";
import { checkNewDealer, type Typed } from "@/dealers/newDealer";

const GOOD: Typed = {
  name: "Sample Motors",
  email: "sample@example.com",
  zipCodes: "92553, 92555 92557,92553",
  languages: ["en", "es"],
};

describe("checkNewDealer", () => {
  it("reads ZIP codes split by spaces or commas, each once", () => {
    expect(checkNewDealer(GOOD)).toEqual({
      problems: [],
      dealer: { ...GOOD, zipCodes: ["92553", "92555", "92557"] },
    });
  });

  it.each([
    [{ name: "" }, "name"],
    [{ name: "x".repeat(101) }, "name"],
    [{ email: "sample" }, "email"],
    [{ email: "two people@example.com" }, "email"],
    [{ zipCodes: "" }, "zipCodes"],
    [{ zipCodes: "92553 9255" }, "zipCodes"],
    [{ zipCodes: "9255392555" }, "zipCodes"],
    [{ languages: [] }, "languages"],
    [{ languages: ["fr"] }, "languages"],
  ])("finds the problem in %j", (change, problem) => {
    expect(checkNewDealer({ ...GOOD, ...change })).toEqual({ dealer: null, problems: [problem] });
  });

  it("finds every problem at once", () => {
    const empty = { name: "", email: "", zipCodes: "", languages: [] };
    expect(checkNewDealer(empty).problems).toEqual(["name", "email", "zipCodes", "languages"]);
  });
});
