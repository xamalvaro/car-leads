import { describe, expect, it } from "vitest";
import type { Answers } from "@/budgetPlan/budgetPlan";
import { LANGUAGES } from "@/language/language";
import { planAsText } from "@/shopper/planContent";
import { fill, wordsFor } from "@/words/words";

const answers: Answers = {
  carUse: "school",
  total: 600,
  insurance: 160,
  gas: 110,
  downPayment: 1500,
  timing: "justLooking",
};

describe.each(LANGUAGES)("the copied plan in %s", (language) => {
  const words = wordsFor(language);
  const { plan } = words;

  it("gives the car money and every answer", () => {
    const text = planAsText(answers, words);
    expect(text).toContain(`$330 ${plan.left.complete}`);
    expect(text).toContain(fill(plan.askDealer.car, { amount: "$330" }));
    expect(text).toContain(`${words.answerNames.downPayment}: $1,500`);
    expect(text).toContain(plan.carType.school.title);
    expect(text).toContain(plan.firstSteps.justLooking.one);
  });

  it("never says the whole total is for the car when costs are unknown", () => {
    const text = planAsText({ ...answers, insurance: "unsure", gas: "unsure" }, words);
    expect(text).toContain(`$600 ${plan.left.insuranceAndGas}`);
    expect(text).not.toContain(plan.left.complete);
    expect(text).not.toContain(fill(plan.askDealer.car, { amount: "$600" }));
    expect(text).toContain(plan.missing.insurance);
    expect(text).toContain(plan.missing.gas);
  });

  it("names an unknown cost even when the known one is already too much", () => {
    const text = planAsText({ ...answers, total: 200, insurance: "unsure", gas: 250 }, words);
    expect(text).toContain(`$50 ${plan.left.over}`);
    expect(text).toContain(plan.missing.insurance);
    expect(text).not.toContain(plan.missing.gas);
  });

  it.each([
    [200, `$70 ${plan.left.over}`, plan.overspent.title],
    [270, `$0 ${plan.left.complete}`, plan.overspent.title],
    [420, `$150 ${plan.left.complete}`, plan.tooLittle.title],
  ])("suggests no car and no dealer with a total of %i", (total, amount, title) => {
    const text = planAsText({ ...answers, total }, words);
    expect(text).toContain(amount);
    expect(text).toContain(title);
    expect(text).not.toContain(plan.askDealer.title);
    for (const { title } of Object.values(plan.carType)) expect(text).not.toContain(title);
  });
});
