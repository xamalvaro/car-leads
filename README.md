# Car leads

A site where shoppers in Southern California ask a car dealer to contact them, in English or Spanish. Start with [PROGRESS.md](PROGRESS.md), then [the spec](docs/SPEC.md), [glossary](GLOSSARY.md) and [coding standards](coding-standards.md).

## Run it

Needs Node 22.18 or newer. The local database also needs [Java 25](https://adoptium.net) or newer.

```
npm install
npm run dev
```

Open http://localhost:3000.

The dealer and admin pages also need the database. Start it in a second window and leave it open:

```
npm run db
```

It is Firebase's own local version of its database, Firestore, and lives only on your computer. The first start downloads it. Every start begins again with the same made-up dealers, people and leads.

Dealers take shoppers in ZIP codes 92551, 92553, 92555 and 92557. The code a shopper is asked for also appears in the window where `npm run dev` runs. No text is sent.

To sign in, open http://localhost:3000/en/dealer/sign-in, enter one of these emails, and open the link that appears in the window where `npm run dev` runs. No email is sent.

| Email | Signs in as |
|---|---|
| `admin@example.com` | The admin, who adds and pauses dealers |
| `sample@example.com` | Sample Motors, with 14 leads |
| `autos@example.com` | Example Autos, with one lead |

## Checks

GitHub runs all of these on every push.

| Command | Checks |
|---|---|
| `npm run typecheck` | Types, and that no translation is missing |
| `npm run lint` | Code mistakes |
| `npm test` | Unit tests, and the access rules, requests and sign-in links in a local database that starts and stops by itself |
| `npm run build`, then `npm run test:browser` | The real pages, in both languages, at 320, 390, 768, 1024 and 1440 px |

The first time, the browser tests need `npx playwright install chromium`. In a Claude cloud session it is already there, for the exact Playwright version in `package.json`.

## Settings

`npm run dev` reads these from `.env.development`. A hosted site needs its own values.

| Setting | What it is |
|---|---|
| `FIRESTORE_EMULATOR_HOST`, `GCLOUD_PROJECT` | Only on your computer: where the local database is. On Firebase, leave both out: the site finds its own database |
| `LIMITS_SECRET` | A long random text, kept secret. It hides who is behind the counted requests that hold back spam |
| `SENDER_HEADER` | The header where the host writes a visitor's internet address, for the same limits. `apphosting.yaml` sets the one for Firebase. Without it, `x-forwarded-for`, which visitors can fake on Firebase |
| `SITE_ADDRESS` | The site's own address, used in sign-in links |
| `PHONE_CODES` | How shoppers' mobile numbers are confirmed. `off`, which it is when missing, saves them unconfirmed. `twilio` texts a code. `log` writes the code to the server's log instead: never use it on a public site |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE` | Only for `twilio`. From the Twilio console; keep the token secret. The service is a Verify service, its ID starts with `VA`, with codes of 6 digits |
| `INCOME_QUESTION` | `on` asks shoppers optional questions about income: how much, from where and for how long. Keep it off until the GM and a lawyer agree |
| `SIGN_IN_LINKS` | `log` writes sign-in links to the server's log. Never use it on a public site: whoever reads the log can sign in. Ticket 5 adds email |

## Setting up Firebase

Not done yet. The project's owner does this once.

The database is free up to 50,000 reads and 20,000 writes a day, and needs no card:

1. Create a project in the [Firebase console](https://console.firebase.google.com). Google Analytics is not needed.
2. In it, create a Firestore database: Standard edition, location `us-central1`, production mode. The location cannot be changed later.
3. In this folder, run `npx firebase login`, then `npx firebase deploy --only firestore:rules --project <project ID>`. This closes the database to everyone but the site.
4. Add the admin: in the console, in Firestore, start a collection `people`. The document ID is the admin's email in small letters. Give it a text field `role` with the value `admin`.

Hosting needs the Blaze plan, which needs a card. A site this small should stay within its free amounts, but nothing stops the bill by itself, so set a budget alert. **Connecting it puts the site online**, contact form included, so do "Before real shoppers see it" in [the spec](docs/SPEC.md) first:

1. Run `npx firebase deploy --only firestore:indexes --project <project ID>`. From then on, old sign-in links, sessions and counted requests are deleted by themselves. This needs Blaze too.
2. Run `npx firebase apphosting:secrets:set LIMITS_SECRET --project <project ID>` and give it a long random text.
3. In the console, under App Hosting, create a backend in `us-central1` from this repository. From then on, every merge to `main` goes online.
4. Add `SITE_ADDRESS` to `apphosting.yaml`, with the site's address.
5. Check that a request arrives, and that the site is told the visitor's address (`SENDER_HEADER`).
6. Turn on backups for Firestore. Consent records must be kept for five years.

Dealers cannot sign in on a hosted site until ticket 5 adds email.

## Where things are

- `src/words`: every phrase, in English and Spanish. The site's name, contact email and footer link are in `names.ts`
- `src/theme/theme.css`: every color, type and motion value
- `src/shopper`: the shopper's screens, from picking a car to sending the request, and "About us"
- `src/cars`: the car drawings, the parking lot and the scene around the car: a street on a computer, a road trip on a phone
- `src/money`: writing dollar amounts
- `src/language`: picking and switching language
- `src/signIn`: sign-in links, sessions and signing out
- `src/dealers`: adding, pausing and listing dealers
- `src/office`: the frame of the dealer, admin and sign-in screens
- `src/matching`: ZIP code and language in, dealers out
- `src/phoneCodes`: texting a code and checking it. Only this knows about Twilio
- `src/leads`: the leads and their consent records. No other code changes them
- `src/database`: what is kept in Firestore, and `access.ts`, which decides who may see it
- `firestore.rules`, `firestore.indexes.json`: who reaches the database directly (nobody), and what it deletes by itself
- `apphosting.yaml`: how Firebase runs the site
- `database`: the local database and its made-up data
- `src/app`: the pages
