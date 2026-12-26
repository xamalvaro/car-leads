import type { Car } from "../src/stock/car.ts";

type Row = [Car["bodyType"], number, string, string, string | null, number, number];

/** Body type, year, make, model, trim, miles and price. None of these cars is for sale anywhere. */
const ROWS: Row[] = [
  ["sedan", 2016, "Nissan", "Sentra", "SV", 88400, 9950],
  ["hatchback", 2017, "Kia", "Rio", "LX", 79300, 11200],
  ["sedan", 2017, "Hyundai", "Elantra", "SE", 74100, 12450],
  ["suv", 2015, "Nissan", "Rogue", "S", 96800, 13300],
  ["hatchback", 2019, "Nissan", "Versa Note", "SV", 58200, 13900],
  ["sedan", 2019, "Kia", "Forte", "LXS", 61700, 14650],
  ["sedan", 2020, "Hyundai", "Accent", "SE", 47900, 15300],
  ["sedan", 2020, "Nissan", "Sentra", "SV", 52300, 16400],
  ["hatchback", 2020, "Toyota", "Corolla Hatchback", "SE", 49800, 18900],
  ["sedan", 2019, "Honda", "Civic", "LX", 55600, 18450],
  ["sedan", 2021, "Toyota", "Corolla", "LE", 38700, 19400],
  ["sedan", 2021, "Nissan", "Altima", "S", 44200, 17900],
  ["sedan", 2018, "Mazda", "3", "Touring", 63900, 15900],
  ["suv", 2019, "Nissan", "Rogue", "SV", 57300, 17600],
  ["suv", 2020, "Nissan", "Kicks", "SR", 41500, 17300],
  ["suv", 2019, "Hyundai", "Tucson", "SEL", 54800, 18200],
  ["suv", 2020, "Chevrolet", "Equinox", "LT", 51200, 18700],
  ["suv", 2018, "Mazda", "CX-5", "Touring", 66400, 18350],
  ["minivan", 2018, "Chrysler", "Pacifica", "Touring", 71900, 17800],
  ["minivan", 2019, "Kia", "Sedona", "LX", 62500, 19300],
  ["coupe", 2018, "Honda", "Civic Coupe", "EX", 60100, 17950],
  ["wagon", 2019, "Subaru", "Outback", "Premium", 64700, 19850],
  ["truck", 2016, "Nissan", "Frontier", "SV", 84500, 17400],
  ["truck", 2017, "Ford", "Ranger", null, 91200, 18900],
  ["suv", 2021, "Honda", "CR-V", "EX", 39400, 26400],
  ["suv", 2021, "Toyota", "RAV4", "LE", 42800, 25900],
  ["suv", 2022, "Nissan", "Rogue", "SV", 31600, 23900],
  ["suv", 2020, "Nissan", "Pathfinder", "SL", 48700, 24600],
  ["suv", 2022, "Hyundai", "Santa Fe", "SEL", 34900, 25300],
  ["suv", 2021, "Kia", "Sorento", "S", 40200, 24800],
  ["minivan", 2020, "Toyota", "Sienna", "LE", 53400, 27900],
  ["minivan", 2020, "Honda", "Odyssey", "EX", 50600, 26800],
  ["sedan", 2022, "Honda", "Accord", "Sport", 30800, 25700],
  ["sedan", 2022, "Toyota", "Camry", "SE", 33500, 24900],
  ["hatchback", 2022, "Volkswagen", "Golf GTI", "S", 28900, 27300],
  ["hatchback", 2023, "Nissan", "Leaf", "SV", 17600, 20900],
  ["coupe", 2019, "Ford", "Mustang", "EcoBoost", 45300, 23400],
  ["truck", 2019, "Ford", "F-150", "XL", 68100, 25800],
  ["truck", 2019, "Nissan", "Frontier", "PRO-4X", 59400, 24700],
  ["truck", 2020, "Toyota", "Tacoma", "SR5", 56200, 29400],
  ["van", 2018, "Ford", "Transit Connect", "XL", 72600, 20400],
  ["van", 2019, "Nissan", "NV200", "SV", 58800, 21300],
  ["truck", 2021, "Chevrolet", "Silverado 1500", "LT", 47100, 34800],
  ["truck", 2022, "Ford", "F-150", "XLT", 35700, 38900],
  ["truck", 2022, "Nissan", "Titan", "SV", 29300, 36400],
  ["suv", 2022, "Toyota", "Highlander", "XLE", 36800, 36900],
  ["suv", 2023, "Nissan", "Pathfinder", "SV", 21400, 33700],
  ["minivan", 2023, "Toyota", "Sienna", "XLE", 24100, 39800],
];

/** A made-up dealer's stock, for a local database, tests and demonstrations. */
export const MADE_UP_STOCK: Car[] = ROWS.map(
  ([bodyType, year, make, model, trim, miles, price], index) => ({
    id: `T${String(1001 + index)}`, bodyType, year, make, model, trim, miles, price, listing: null,
  }),
);
