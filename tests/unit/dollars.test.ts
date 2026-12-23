import { expect, it } from "vitest";
import { formatDollars } from "@/money/dollars";

it("formats whole dollars", () => {
  expect(formatDollars(1500)).toBe("$1,500");
});
