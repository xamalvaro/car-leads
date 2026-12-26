import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { MADE_UP_STOCK } from "./madeUpStock.mts";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const SAMPLE = "sample-motors";
const AUTOS = "example-autos";

const RIVERSIDE_AND_MORENO_VALLEY = [
  "92501", "92503", "92504", "92505", "92506", "92507", "92508",
  "92551", "92553", "92555", "92557",
];

/** The calendar day in Southern California, some days from now. */
const dayIn = (days: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(Date.now() + days * DAY);

/** What nobody has to answer. */
const SKIPPED = {
  timing: null, priceRange: null, wantedCar: null, callTime: null, visitDay: null, tradeIn: null,
  downPayment: null, payment: null, incomeRange: null, incomeSource: null, incomeTime: null,
};
const visit = (days: number) => ({ request: "visit", visitDay: dayIn(days) });

type Row = [string, string, string, string, string | null, string | null, string, number, object?];

/**
 * Dealer, status, language, name, mobile, email, ZIP code, how long ago it came in, and
 * their other answers. Without them, they ask for a call, or for an email if that is all
 * they gave.
 */
const LEADS: Row[] = [
  [SAMPLE, "new", "es", "Test Shopper One", "951-555-0101", null, "92504", HOUR, {
    carUse: "family", timing: "thisWeek", priceRange: "from15000", downPayment: 2000, tradeIn: "paidOff",
    payment: "dealerFinancing", callTime: "evening", wantedCar: "Honda CR-V",
  }],
  [SAMPLE, "new", "en", "Test Shopper Two", "951-555-0102", null, "92503", 3 * HOUR, {
    carUse: "work", ...visit(2), timing: "thisMonth", priceRange: "from20000", payment: "cash", contactMethod: "text",
  }],
  [SAMPLE, "new", "es", "Test Shopper Three", null, "three@example.com", "92551", DAY, { carUse: "school", priceRange: "under15000", timing: "justLooking" }],
  [SAMPLE, "reached", "en", "Test Shopper Four", "951-555-0104", null, "92507", 29 * HOUR, {
    ...visit(1), priceRange: "from30000", tradeIn: "stillPaying", downPayment: 5000, payment: "ownBank",
  }],
  [SAMPLE, "reached", "es", "Test Shopper Five", "951-555-0101", null, "92505", 6 * DAY, { carUse: "errands", contactMethod: "text" }],
  [SAMPLE, "came_in", "en", "Test Shopper Six", "951-555-0106", "six@example.com", "92504", 8 * DAY, { ...visit(-3), downPayment: 1000 }],
  [SAMPLE, "new", "en", "Test Shopper Seven", null, "seven@example.com", "92551", 9 * DAY, { timing: "thisWeek", downPayment: 0 }],
  [SAMPLE, "sold", "es", "Test Shopper Eight", "951-555-0108", null, "92501", 15 * DAY],
  [SAMPLE, "came_in", "en", "Test Shopper Ten", "951-555-0110", null, "92506", 17 * DAY],
  [SAMPLE, "bad", "es", "Test Shopper Eleven", "951-555-0111", null, "92504", 18 * DAY, { badReason: "wrongNumber" }],
  [SAMPLE, "came_in", "es", "Test Shopper Twelve", null, "twelve@example.com", "92551", 24 * DAY],
  [SAMPLE, "sold", "en", "Test Shopper Thirteen", "951-555-0113", null, "92503", 32 * DAY],
  [SAMPLE, "reached", "en", "Test Shopper Fourteen", "951-555-0114", null, "92508", 33 * DAY],
  [SAMPLE, "sold", "es", "Test Shopper Fifteen", "951-555-0115", null, "92551", 45 * DAY],
  [AUTOS, "new", "en", "Test Shopper Nine", "951-555-0109", null, "92509", 2 * HOUR, { priceRange: "under15000" }],
];

/** Made-up people and dealers. It only ever writes to a local database. */
export async function addMadeUpData(host: string, project: string) {
  process.env.FIRESTORE_EMULATOR_HOST = host;
  const app = initializeApp({ projectId: project }, "made-up data");
  const database = getFirestore(app);
  const batch = database.batch();
  const now = Date.now();
  const createdAt = Timestamp.fromMillis(now);
  const names: Record<string, string> = { [SAMPLE]: "Sample Motors", [AUTOS]: "Example Autos" };

  batch.create(database.doc(`dealers/${SAMPLE}`), {
    name: names[SAMPLE], paused: false, createdAt, waitingSince: Timestamp.fromMillis(now - HOUR),
    zipCodes: RIVERSIDE_AND_MORENO_VALLEY, languages: ["en", "es"],
  });
  batch.create(database.doc(`dealers/${AUTOS}`), {
    name: names[AUTOS], paused: false, createdAt, waitingSince: Timestamp.fromMillis(now - 2 * HOUR),
    zipCodes: ["92504", "92509"], languages: ["en"],
  });
  batch.create(database.doc(`dealers/${SAMPLE}/stock/current`), {
    cars: MADE_UP_STOCK, updatedAt: Timestamp.fromMillis(now - HOUR),
  });
  batch.create(database.doc("people/admin@example.com"), { role: "admin", createdAt });
  batch.create(database.doc("people/sample@example.com"), { role: "dealer", dealerId: SAMPLE, createdAt });
  batch.create(database.doc("people/autos@example.com"), { role: "dealer", dealerId: AUTOS, createdAt });

  for (const [dealerId, status, language, name, mobile, email, zipCode, ago, told] of LEADS) {
    const lead = database.collection(`dealers/${dealerId}/leads`).doc();
    const cameIn = Timestamp.fromMillis(now - ago);
    batch.create(lead, {
      ...SKIPPED, carUse: "family", request: "call", contactMethod: mobile ? "call" : "email", badReason: null,
      ...told,
      status, language, name, mobile, email, zipCode, createdAt: cameIn,
      ad: { source: null, campaign: null, content: null },
      duplicateMobile: name === "Test Shopper One", history: [], offers: [],
    });
    batch.create(database.doc(`consentRecords/${lead.id}`), {
      dealerId, dealerName: names[dealerId], wording: `Made-up consent for ${names[dealerId]}`,
      language, formVersion: "made-up", agreedAt: cameIn,
    });
  }
  await batch.commit();
  await deleteApp(app);
}
