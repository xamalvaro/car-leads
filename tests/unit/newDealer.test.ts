import { describe, expect, it } from "vitest";
import { changesTo, checkDealer, type Typed } from "@/dealers/newDealer";

const GOOD: Typed = {
  name: "Sample Motors",
  emails: "Sample@example.com, second@example.com;sample@example.com",
  zipCodes: "92553, 92555 92557,92553",
  languages: ["en", "es"],
};

describe("checkDealer", () => {
  it("reads emails and ZIP codes split by spaces or commas, each once", () => {
    expect(checkDealer(GOOD)).toEqual({
      problems: [],
      dealer: {
        ...GOOD,
        emails: ["sample@example.com", "second@example.com"],
        zipCodes: ["92553", "92555", "92557"],
      },
    });
  });

  it.each([
    [{ name: "" }, { name: "name" }],
    [{ name: "x".repeat(101) }, { name: "name" }],
    [{ emails: " " }, { name: "emails" }],
    [{ emails: "sample a@example.com" }, { name: "emailsWrong", wrong: ["sample"] }],
    [{ emails: "two people@example.com a/b@example.com" }, { name: "emailsWrong", wrong: ["two", "a/b@example.com"] }],
    [{ zipCodes: "" }, { name: "zipCodes" }],
    [{ zipCodes: "92553 9255, 92555 x" }, { name: "zipCodesWrong", wrong: ["9255", "x"] }],
    [{ zipCodes: "9255392555" }, { name: "zipCodesWrong", wrong: ["9255392555"] }],
    [{ languages: [] }, { name: "languages" }],
    [{ languages: ["fr"] }, { name: "languages" }],
  ])("finds the problem in %j", (change, problem) => {
    expect(checkDealer({ ...GOOD, ...change })).toEqual({ dealer: null, problems: [problem] });
  });

  it("finds every problem at once", () => {
    const empty = { name: "", emails: "", zipCodes: "", languages: [] };
    expect(checkDealer(empty).problems.map(({ name }) => name)).toEqual([
      "name", "emails", "zipCodes", "languages",
    ]);
  });

  it("finds only what was changed in a dealer", () => {
    const before = checkDealer(GOOD).dealer!;
    const nothing = { added: [], removed: [] };
    expect(changesTo(before, { ...before, zipCodes: ["92557", "92555", "92501"] })).toEqual({
      name: null, emails: nothing, languages: nothing,
      zipCodes: { added: ["92501"], removed: ["92553"] },
    });
  });
});
