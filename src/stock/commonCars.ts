import type { BodyType } from "./car";

/** Models people often ask for, so the bot knows what kind of car one is when none is in stock. */
export const COMMON_CARS: Record<string, Partial<Record<BodyType, string[]>>> = {
  Acura: { sedan: ["TLX", "ILX"], suv: ["MDX", "RDX"] },
  Audi: { sedan: ["A3", "A4", "A6"], suv: ["Q3", "Q5", "Q7"] },
  BMW: { suv: ["X1", "X3", "X5"] },
  Chevrolet: {
    sedan: ["Malibu", "Cruze", "Impala"], hatchback: ["Spark", "Bolt"], coupe: ["Camaro", "Corvette"],
    suv: ["Equinox", "Trax", "Traverse", "Tahoe", "Suburban", "Blazer", "Trailblazer"],
    truck: ["Silverado", "Colorado"],
  },
  Chrysler: { sedan: ["300"], minivan: ["Pacifica", "Town & Country"] },
  Dodge: { sedan: ["Charger"], coupe: ["Challenger"], suv: ["Durango", "Journey"], minivan: ["Grand Caravan"] },
  Ford: {
    sedan: ["Fusion"], hatchback: ["Focus", "Fiesta"], coupe: ["Mustang"],
    suv: ["Escape", "Explorer", "Edge", "Expedition", "Bronco"],
    truck: ["F-150", "F-250", "Ranger", "Maverick"], van: ["Transit"],
  },
  GMC: { suv: ["Terrain", "Acadia", "Yukon"], truck: ["Sierra", "Canyon"] },
  Honda: {
    sedan: ["Accord", "Civic", "Insight"], hatchback: ["Fit"], minivan: ["Odyssey"],
    suv: ["CR-V", "HR-V", "Pilot", "Passport"], truck: ["Ridgeline"],
  },
  Hyundai: { sedan: ["Elantra", "Sonata", "Accent"], suv: ["Tucson", "Santa Fe", "Palisade", "Kona", "Venue"] },
  Jeep: { suv: ["Wrangler", "Grand Cherokee", "Cherokee", "Compass", "Renegade"], truck: ["Gladiator"] },
  Kia: {
    sedan: ["Forte", "K5", "Optima", "K4"], hatchback: ["Soul", "Rio"], minivan: ["Carnival", "Sedona"],
    suv: ["Sportage", "Sorento", "Telluride", "Seltos"],
  },
  Lexus: { sedan: ["ES", "IS"], suv: ["RX", "NX", "GX"] },
  Mazda: { sedan: ["3", "6"], suv: ["CX-5", "CX-30", "CX-9", "CX-50", "CX-90"] },
  Nissan: {
    sedan: ["Altima", "Sentra", "Versa", "Maxima"], hatchback: ["Leaf"],
    suv: ["Rogue", "Kicks", "Murano", "Pathfinder", "Armada", "Juke"], truck: ["Frontier", "Titan"],
  },
  Ram: { truck: ["1500", "2500", "3500"], van: ["ProMaster"] },
  Subaru: { sedan: ["Impreza", "Legacy", "WRX"], wagon: ["Outback"], suv: ["Forester", "Crosstrek", "Ascent"] },
  Tesla: { sedan: ["Model 3", "Model S"], suv: ["Model Y", "Model X"] },
  Toyota: {
    sedan: ["Camry", "Corolla", "Avalon"], hatchback: ["Prius", "Yaris"], minivan: ["Sienna"],
    suv: ["RAV4", "Highlander", "4Runner", "C-HR", "Venza", "Sequoia"], truck: ["Tacoma", "Tundra"],
  },
  Volkswagen: { sedan: ["Jetta", "Passat"], hatchback: ["Golf"], suv: ["Tiguan", "Atlas", "Taos"] },
};
