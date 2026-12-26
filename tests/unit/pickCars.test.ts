import { describe, expect, it } from "vitest";
import { CAR_USES } from "@/cars/carUse";
import { PRICE_RANGES } from "@/leads/newLead";
import type { Car } from "@/stock/car";
import { findCars, pickCars, type Suggestion, type Wish } from "@/stock/pickCars";
import { wordsFor } from "@/words/words";
import { MADE_UP_STOCK } from "../../database/madeUpStock.mts";

const wish = (changes: Partial<Wish> = {}): Wish => ({
  carUse: "family", priceRange: null, wantedCar: null, ...changes,
});

let nextId = 0;
const car = (changes: Partial<Car> = {}): Car => ({
  id: `C${(nextId += 1)}`, year: 2020, make: "Honda", model: `Model ${nextId}`, trim: null,
  bodyType: "suv", miles: 40000, price: 17000, listing: null, ...changes,
});

const ids = (suggestions: Suggestion[]) => suggestions.map(({ car: { id } }) => id);
const models = (suggestions: Suggestion[]) => suggestions.map(({ car: { model } }) => model);

describe("pickCars", () => {
  it.each(CAR_USES.flatMap((carUse) => PRICE_RANGES.map((range) => [carUse, range] as const)))(
    "for %s and %s, picks at most three different cars, all in the range",
    (carUse, priceRange) => {
      const { picks, others, counts } = pickCars(MADE_UP_STOCK, wish({ carUse, priceRange }));
      expect(picks.length).toBe(Math.min(3, counts.fitting));
      expect(picks.every(({ price }) => price === "within")).toBe(true);
      expect(new Set(ids([...picks, ...others])).size).toBe(MADE_UP_STOCK.length);
    },
  );

  it.each([
    ["under15000", 14999, "within"],
    ["under15000", 15000, "above"],
    ["from15000", 14999, "below"],
    ["from15000", 15000, "within"],
    ["from15000", 19999, "within"],
    ["from15000", 20000, "above"],
    ["from30000", 29999, "below"],
    ["from30000", 250000, "within"],
  ] as const)("for %s, a car of $%i is %s the range", (priceRange, price, where) => {
    const { picks, others } = pickCars([car({ price })], wish({ priceRange }));
    expect([...picks, ...others][0].price).toBe(where);
    expect(picks).toHaveLength(where === "within" ? 1 : 0);
  });

  it("picks from every price when the shopper gave no range", () => {
    const stock = [car({ price: 9000 }), car({ price: 45000 })];
    const { picks, counts } = pickCars(stock, wish());
    expect(picks.map(({ price }) => price)).toEqual([null, null]);
    expect(counts).toEqual({ inStock: 2, inRange: 2, fitting: 2 });
  });

  it("never picks what they already got, and lists it last", () => {
    const cars = [car(), car(), car(), car()];
    const [sent] = pickCars(cars, wish()).picks;
    const { picks, others } = pickCars(cars, wish(), new Set([sent.car.id]));
    expect(picks).toHaveLength(3);
    expect(ids(picks)).not.toContain(sent.car.id);
    expect(others.at(-1)).toMatchObject({ car: { id: sent.car.id }, alreadySent: true });
    // The model they asked for was sent: another kind of car, but not "you have none".
    const crv = car({ model: "CR-V" });
    const again = pickCars([crv, cars[0]], wish({ wantedCar: "cr-v" }), new Set([crv.id]));
    expect(ids(again.picks)).toEqual([cars[0].id]);
    expect(again.notes).toEqual([]);
  });

  it("picks fewer than three instead of a car that does not fit", () => {
    const fits = car();
    const stock = [car({ price: 45000 }), car({ bodyType: "coupe" }), fits];
    const { picks, others, counts } = pickCars(stock, wish({ priceRange: "from15000" }));
    expect(ids(picks)).toEqual([fits.id]);
    // The salesperson can still choose them, the one in the price range first.
    expect(others.map(({ price }) => price)).toEqual(["within", "above"]);
    expect(counts).toEqual({ inStock: 3, inRange: 2, fitting: 1 });
  });

  it("lists cars outside the range by how close their price is", () => {
    const stock = [car({ price: 39000 }), car({ price: 20500 }), car({ price: 13000 })];
    const { others } = pickCars(stock, wish({ priceRange: "from15000" }));
    expect(others.map(({ car: { price } }) => price)).toEqual([20500, 13000, 39000]);
  });

  it("picks nothing from an empty stock", () => {
    expect(pickCars([], wish())).toEqual({
      picks: [], others: [], counts: { inStock: 0, inRange: 0, fitting: 0 }, notes: [],
    });
  });

  it.each([
    ["family", "suv", "coupe"],
    ["work", "truck", "suv"],
    ["school", "sedan", "suv"],
    ["errands", "hatchback", "minivan"],
  ] as const)("for %s, puts a %s before a %s", (carUse, better, worse) => {
    const stock = [car({ bodyType: worse }), car({ bodyType: better })];
    const { picks, others } = pickCars(stock, wish({ carUse }));
    expect([...picks, ...others][0].car.bodyType).toBe(better);
  });

  it("puts the newer car with fewer miles first, then the cheaper one", () => {
    const old = car({ year: 2015, miles: 90000 });
    const same = car();
    const cheaper = car({ price: 16000 });
    expect(ids(pickCars([old, same, cheaper], wish()).picks)).toEqual([cheaper.id, same.id, old.id]);
  });

  it("offers a choice of models instead of three of the same", () => {
    const rogue = { model: "Rogue", miles: 10000 };
    const stock = [car(rogue), car(rogue), car(rogue), car({ model: "CX-5" }), car({ model: "Tucson" })];
    expect(models(pickCars(stock, wish()).picks).sort()).toEqual(["CX-5", "Rogue", "Tucson"]);
  });

  it.each([
    ["honda crv", "CR-V"],
    ["CR-V 2021", "CR-V"],
    ["una cr v blanca", "CR-V"],
    ["Ford F150", "F-150"],
    ["mazda 3", "3"],
    ["Corolla o Civic", "Civic"],
  ])("finds the car in %j", (wantedCar, model) => {
    const stock = [
      car({ make: "Honda", model: "CR-V" }), car({ make: "Honda", model: "Civic", bodyType: "sedan" }),
      car({ make: "Ford", model: "F-150", bodyType: "truck" }),
      car({ make: "Mazda", model: "3", bodyType: "sedan" }), car({ make: "Kia", model: "Sorento" }),
    ];
    const [first] = pickCars(stock, wish({ wantedCar })).picks;
    expect([first.car.model, first.asked]).toEqual([model, "model"]);
  });

  it("offers more than one of the model they asked for", () => {
    const stock = [car({ model: "Civic" }), car({ model: "Civic" }), car({ model: "Pilot" })];
    const { picks } = pickCars(stock, wish({ wantedCar: "Civic" }));
    expect(models(picks)).toEqual(["Civic", "Civic", "Pilot"]);
  });

  it.each([
    ["chevy", "make"], ["una troca", "bodyType"], ["pickup truck", "bodyType"],
    ["3 rows of seats", null], ["something red", null],
  ])("understands %j as %s", (wantedCar, asked) => {
    const stock = [car({ make: "Chevrolet", model: "3", bodyType: "truck" })];
    const { picks, others } = pickCars(stock, wish({ wantedCar }));
    expect([...picks, ...others][0].asked).toBe(asked);
    // Not a family car, so it is only picked when they asked for it.
    expect(picks).toHaveLength(asked ? 1 : 0);
  });

  it("does not pick the car they asked for when it is out of their price range", () => {
    const stock = [car({ model: "Civic", price: 28000 })];
    expect(pickCars(stock, wish({ wantedCar: "Civic", priceRange: "from15000" })).picks).toEqual([]);
  });

  it("gives the same cars whatever order the stock is in", () => {
    const one = pickCars(MADE_UP_STOCK, wish({ priceRange: "from20000" }));
    const other = pickCars([...MADE_UP_STOCK].reverse(), wish({ priceRange: "from20000" }));
    expect(other).toEqual(one);
  });
});

describe("pickCars, for a shopper who typed a car", () => {
  const sedan = (model: string, price: number, make = "Toyota") => car({ make, model, price, bodyType: "sedan" });
  const camry = sedan("Camry", 24245);
  const corolla = sedan("Corolla", 17000);
  const k5 = sedan("K5", 17000, "Kia");
  const suv = car({ price: 17000 });
  const stock = [suv, k5, corolla, camry];
  const ask = (wantedCar: string, changes: Partial<Wish> = {}, cars = stock) =>
    pickCars(cars, wish({ wantedCar, priceRange: "from15000", ...changes }));

  it.each(CAR_USES)("puts a Camry just above their range first, then sedans, for %s", (carUse) => {
    const { picks, notes } = ask("Camry", { carUse });
    expect(ids(picks)).toEqual([camry.id, corolla.id, k5.id]);
    expect(picks.map(({ asked, price }) => [asked, price])).toEqual([
      ["model", "above"], ["similar", "within"], ["similar", "within"],
    ]);
    expect(notes).toEqual([{ kind: "outsideRange", car: camry }]);
  });

  it("picks no more than one car outside the range, the nearest", () => {
    const nearer = sedan("Camry", 21000);
    expect(ids(ask("camry", {}, [...stock, nearer]).picks)).toEqual([nearer.id, corolla.id, k5.id]);
  });

  it("does not pick it far outside the range, but says so and lists it first", () => {
    const { picks, others, notes } = ask("camry", { priceRange: "under15000" }, [camry, sedan("Forte", 14000, "Kia"), suv]);
    expect(models(picks)).toEqual(["Forte"]);
    expect(others[0].car).toBe(camry);
    expect(notes).toEqual([{ kind: "outsideRange", car: camry }]);
  });

  it("offers the same kind of car when the model is not in stock", () => {
    const { picks, notes } = ask("Honda Accord");
    expect(ids(picks).sort()).toEqual([corolla.id, k5.id].sort());
    expect(notes).toEqual([{ kind: "notInStock", name: "Honda Accord" }]);
  });

  it("goes by the use, and says so, when nothing like it is in the range", () => {
    const { picks, notes } = ask("Tacoma");
    expect(ids(picks)).toContain(suv.id);
    expect(notes.map(({ kind }) => kind)).toEqual(["notInStock", "nothingLikeIt"]);
  });

  it.each(["truck", "una troca", "Tacoma"])("says so when every car like a %j was sent", (typed) => {
    const truck = car({ make: "Toyota", model: "Tacoma", bodyType: "truck" });
    const other = { ...truck, id: "other truck" };
    const cars = [suv, truck, other];
    const one = pickCars(cars, wish({ wantedCar: typed }), new Set([truck.id]));
    expect([ids(one.picks), one.notes]).toEqual([[other.id], []]);
    const none = pickCars(cars, wish({ wantedCar: typed }), new Set([truck.id, other.id]));
    expect([ids(none.picks), none.notes]).toEqual([[suv.id], [{ kind: "noMoreLikeIt" }]]);
  });

  it("says when it can't tell which car they mean", () => {
    expect(ask("something red").notes).toEqual([{ kind: "unknown" }]);
    expect(ask("  ").notes).toEqual([]);
  });

  it("has nothing to say when the car is there and in the range", () => {
    expect(ask("corolla").notes).toEqual([]);
  });
});

describe("findCars", () => {
  const { picks, others } = pickCars(MADE_UP_STOCK, wish());
  const find = (typed: string) => findCars([...picks, ...others], typed, wordsFor("en").bodyTypes);

  it("finds by name, however it is written, and by stock number", () => {
    expect(models(find("cr-v"))).toEqual(["CR-V"]);
    expect(models(find("honda crv"))).toEqual(["CR-V"]);
    expect(ids(find("t1001"))).toEqual(["T1001"]);
    expect(find("2022 ford")).toHaveLength(1);
    expect(find("spaceship")).toEqual([]);
  });

  it.each([
    ["truck", ["truck"]], ["Trucks", ["truck"]], ["pickup", ["truck"]], ["pick up", ["truck"]],
    ["troca", ["truck"]], ["camioneta", ["suv", "truck"]], ["van", ["minivan", "van"]],
    ["minivan", ["minivan"]], ["mini-van", ["minivan"]], ["SUV", ["suv"]], ["sedan", ["sedan"]],
    ["sedanes", ["sedan"]], ["hatchback", ["hatchback"]], ["coupé", ["coupe"]], ["vagoneta", ["wagon"]],
  ])("finds the kinds of car that %j means", (typed, kinds) => {
    const found = find(typed).map(({ car: { bodyType } }) => bodyType);
    expect([...new Set(found)].sort()).toEqual(kinds);
    // All of that kind, not only the ones with the word in their name.
    expect(found).toHaveLength(MADE_UP_STOCK.filter(({ bodyType }) => found.includes(bodyType)).length);
  });

  it("finds a kind together with a name, and by what the page calls it", () => {
    expect(models(find("ford truck")).sort()).toEqual(["F-150", "F-150", "Ranger"]);
    expect(find("honda truck")).toEqual([]);
    const { bodyTypes } = wordsFor("es");
    const vans = findCars([...picks, ...others], "Van de carga", bodyTypes);
    expect(models(vans).sort()).toEqual(["NV200", "Transit Connect"]);
  });

  it("shows everything until something is typed", () => {
    expect(find("  ")).toHaveLength(MADE_UP_STOCK.length);
  });
});
