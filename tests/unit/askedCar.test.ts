import { describe, expect, it } from "vitest";
import { readAskedCar } from "@/stock/askedCar";
import { MADE_UP_STOCK } from "../../database/madeUpStock.mts";

const read = (typed: string) => {
  const { models, makes, bodyTypes } = readAskedCar(typed, MADE_UP_STOCK);
  return {
    models: [...new Set(models.map(({ make, model }) => `${make} ${model}`))].sort(),
    makes: [...makes], bodyTypes: [...bodyTypes],
  };
};

describe("readAskedCar", () => {
  it.each([
    ["Camry", "Toyota Camry"],
    ["toyota camery", "Toyota Camry"],
    ["2022 cammry blanco", "Toyota Camry"],
    ["Hunday elantra", "Hyundai Elantra"],
    ["nissan rouge", "Nissan Rogue"],
    ["Corrola", "Toyota Corolla"],
    ["corolla hatchback", "Toyota Corolla Hatchback"],
    ["chevy silverado", "Chevrolet Silverado"],
    ["quiero un acord", "Honda Accord"],
    ["Jeep Wrangler", "Jeep Wrangler"],
    ["ram 1500", "Ram 1500"],
  ])("knows that %j is a %s", (typed, model) => {
    expect(read(typed).models).toContain(model);
  });

  it.each(["", "something red", "cheap", "3 rows of seats", "good price range", "to fit my family", "white, low miles"])(
    "finds no car in %j",
    (typed) => {
      expect(read(typed)).toEqual({ models: [], makes: [], bodyTypes: [] });
    },
  );

  it("finds one model only, where a name is part of another", () => {
    expect(read("corolla hatchback").models).toEqual(["Toyota Corolla Hatchback"]);
    expect(read("silverado 1500").models.some((name) => name.startsWith("Ram"))).toBe(false);
  });

  it("knows kinds of cars, one or many, in both languages", () => {
    expect(read("trucks").bodyTypes).toEqual(["truck"]);
    expect(read("camioneta honda")).toEqual({ models: [], makes: ["honda"], bodyTypes: ["suv", "truck"] });
  });
});
