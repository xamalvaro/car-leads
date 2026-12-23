import { describe, expect, it } from "vitest";
import { budgetPlan, type Answers } from "@/budgetPlan/budgetPlan";

const answers: Answers = {
  carUse: "family",
  total: 600,
  insurance: 160,
  gas: 110,
  downPayment: 1000,
  timing: "thisMonth",
};

describe("budgetPlan", () => {
  it("leaves the total minus insurance and gas for the car", () => {
    expect(budgetPlan(answers)).toEqual({
      left: 330,
      missing: null,
      verdict: {
        kind: "enough",
        carUse: "family",
        tellDealer: { covers: "car", amount: 330 },
      },
    });
  });

  it.each([
    [{ insurance: "unsure", gas: "unsure" }, 600, "insuranceAndGas"],
    [{ insurance: "unsure" }, 490, "insurance"],
    [{ gas: "unsure" }, 440, "gas"],
  ] as const)("does not call it car money while %o", (unsure, left, missing) => {
    const plan = budgetPlan({ ...answers, ...unsure });
    expect(plan).toMatchObject({ left, missing });
    // The dealer hears the whole total, and that it covers more than the car.
    expect(plan.verdict).toMatchObject({
      tellDealer: { covers: "carInsuranceAndGas", amount: 600 },
    });
  });

  it.each([
    [421, "enough"],
    [420, "tooLittle"],
    [271, "tooLittle"],
    [270, "overspent"],
    [200, "overspent"],
  ])("with a total of %i and $270 of costs: %s", (total, kind) => {
    expect(budgetPlan({ ...answers, total }).verdict.kind).toBe(kind);
  });

  it("suggests no car and no dealer amount when too little is left", () => {
    for (const total of [420, 200]) {
      const { verdict } = budgetPlan({ ...answers, total });
      expect(Object.keys(verdict)).toEqual(["kind"]);
    }
  });
});
