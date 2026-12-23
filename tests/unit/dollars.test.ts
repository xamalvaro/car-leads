import { describe, expect, it } from "vitest";
import { formatDollars, parseDollars } from "@/money/dollars";

describe("parseDollars", () => {
  it.each([
    ["400", 400],
    ["0", 0],
    [" $1,200 ", 1200],
    ["1.200", 1200],
    ["400.50", 401],
    ["400,25", 400],
    ["400.", 400],
    ["99999", 99_999],
  ])("reads %j as %i", (typed, amount) => {
    expect(parseDollars(typed)).toBe(amount);
  });

  it.each(["", "abc", "-50", "4 00x", "1e3", "100000", "99999.99", "1,20,0"])(
    "refuses %j",
    (typed) => {
      expect(parseDollars(typed)).toBeNull();
    },
  );
});

it("formats whole dollars", () => {
  expect(formatDollars(1500)).toBe("$1,500");
});
