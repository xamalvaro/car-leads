import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const SAMPLE = "sample-motors";
const AUTOS = "example-autos";

/** Dealer, status, language, name, mobile, email, ZIP code, and how long ago it came in. */
const LEADS = [
  [SAMPLE, "new", "es", "Test Shopper One", "951-555-0101", null, "92553", HOUR],
  [SAMPLE, "new", "en", "Test Shopper Two", "951-555-0102", null, "92557", 3 * HOUR],
  [SAMPLE, "new", "es", "Test Shopper Three", null, "three@example.com", "92551", DAY],
  [SAMPLE, "reached", "en", "Test Shopper Four", "951-555-0104", null, "92553", 29 * HOUR],
  [SAMPLE, "reached", "es", "Test Shopper Five", "951-555-0105", null, "92557", 6 * DAY],
  [SAMPLE, "came_in", "en", "Test Shopper Six", "951-555-0106", "six@example.com", "92553", 8 * DAY],
  [SAMPLE, "reached", "en", "Test Shopper Seven", null, "seven@example.com", "92551", 9 * DAY],
  [SAMPLE, "sold", "es", "Test Shopper Eight", "951-555-0108", null, "92553", 15 * DAY],
  [SAMPLE, "came_in", "en", "Test Shopper Ten", "951-555-0110", null, "92557", 17 * DAY],
  [SAMPLE, "reached", "es", "Test Shopper Eleven", "951-555-0111", null, "92553", 18 * DAY],
  [SAMPLE, "came_in", "es", "Test Shopper Twelve", null, "twelve@example.com", "92551", 24 * DAY],
  [SAMPLE, "sold", "en", "Test Shopper Thirteen", "951-555-0113", null, "92553", 32 * DAY],
  [SAMPLE, "reached", "en", "Test Shopper Fourteen", "951-555-0114", null, "92557", 33 * DAY],
  [SAMPLE, "sold", "es", "Test Shopper Fifteen", "951-555-0115", null, "92551", 45 * DAY],
  [AUTOS, "new", "en", "Test Shopper Nine", "951-555-0109", null, "92555", 2 * HOUR],
] as const;

/** Made-up people and dealers. It only ever writes to a local database. */
export async function addMadeUpData(host: string, project: string) {
  process.env.FIRESTORE_EMULATOR_HOST = host;
  const app = initializeApp({ projectId: project }, "made-up data");
  const database = getFirestore(app);
  const batch = database.batch();
  const now = Date.now();
  const createdAt = Timestamp.fromMillis(now);
  const names = { [SAMPLE]: "Sample Motors", [AUTOS]: "Example Autos" };

  batch.create(database.doc(`dealers/${SAMPLE}`), {
    name: names[SAMPLE], paused: false, createdAt, waitingSince: Timestamp.fromMillis(now - HOUR),
    zipCodes: ["92551", "92553", "92557"], languages: ["en", "es"],
  });
  batch.create(database.doc(`dealers/${AUTOS}`), {
    name: names[AUTOS], paused: false, createdAt, waitingSince: Timestamp.fromMillis(now - 2 * HOUR),
    zipCodes: ["92553", "92555"], languages: ["en"],
  });
  batch.create(database.doc("people/admin@example.com"), { role: "admin", createdAt });
  batch.create(database.doc("people/sample@example.com"), { role: "dealer", dealerId: SAMPLE, createdAt });
  batch.create(database.doc("people/autos@example.com"), { role: "dealer", dealerId: AUTOS, createdAt });

  for (const [dealerId, status, language, name, mobile, email, zipCode, ago] of LEADS) {
    const lead = database.collection(`dealers/${dealerId}/leads`).doc();
    const cameIn = Timestamp.fromMillis(now - ago);
    const visitDay = new Date(now - ago + 2 * DAY).toISOString().slice(0, 10);
    batch.create(lead, {
      status, language, name, mobile, email, zipCode, createdAt: cameIn,
      carUse: "family", downPayment: 1000, timing: "thisMonth", priceRange: "from10000",
      contactMethod: mobile ? "call" : "email", request: mobile ? "call" : "visit",
      visitDay: mobile ? null : visitDay, visitTime: mobile ? null : "morning",
      callTime: null, tradeIn: null, payment: null, wantedCar: null,
      incomeRange: null, incomeSource: null, incomeTime: null,
      ad: { source: null, campaign: null, content: null },
      mobileConfirmed: false, duplicateMobile: false,
    });
    batch.create(database.doc(`consentRecords/${lead.id}`), {
      dealerId, dealerName: names[dealerId], wording: `Made-up consent for ${names[dealerId]}`,
      language, formVersion: "made-up", agreedAt: cameIn,
    });
  }
  await batch.commit();
  await deleteApp(app);
}
