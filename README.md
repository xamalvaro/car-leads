# Car leads

A site where shoppers in Southern California ask a car dealer to contact them, in English or Spanish. Start with [PROGRESS.md](PROGRESS.md), then [the spec](docs/SPEC.md), [glossary](GLOSSARY.md), [shared standards](standards.md) and [coding standards](coding-standards.md).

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

Dealers take shoppers in Riverside and Moreno Valley, such as ZIP codes 92504 and 92553.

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
| `SITE_OPEN` | `on` lets everyone in. Without it, a hosted site shows nothing without its password. `npm run dev` is always open |
| `SITE_PASSWORD` | The password of a site that is not open yet. The browser asks for a user name too: any will do. Without a password, nobody gets in |
| `SITE_ADDRESS` | The site's own address, used in sign-in links |
| `INCOME_QUESTION` | `on` asks shoppers optional questions about income: how much, from where and for how long. Keep it off until the GM and a lawyer agree |
| `SIGN_IN_LINKS` | `log` writes sign-in links to the server's log. Never use it on a public site: whoever reads the log can sign in. Ticket 5 adds email |

## Setting up Firebase

The project exists: `car-leads-2b786`, set in `.firebaserc`. Its database exists, is closed to strangers (checked 2026-12-25) and has its admin. Hosting is not set up yet.

The site needs none of the web settings that the Firebase console offers to copy, `apiKey` included. Only our server talks to the database, and on Firebase it is recognized without a key. Never make or share a service account key for it.

The database is free up to 50,000 reads and 20,000 writes a day, and needs no card. In the [Firebase console](https://console.firebase.google.com/project/car-leads-2b786/firestore):

1. Create a Firestore database: Standard edition, ID `(default)`, location `us-central1`, production mode. The location cannot be changed later. Production mode closes the database to everyone but the site.
2. Add the admin: start a collection `people`. The document ID is the admin's email in small letters. Give it a text field `role` with the value `admin`.

Hosting needs the Blaze plan, which needs a card. A site this small should stay within its free amounts, but nothing stops the bill by itself, so set a budget alert.

A test site comes first. It stays behind a password (`src/proxy.ts`), so no shopper reaches it:

1. In this folder, run `npx firebase login`, then `npx firebase deploy --only firestore`. This puts our own access rules in place, and from then on, old sign-in links, sessions, counted requests and last-dealer records are deleted by themselves. This needs Blaze too.
2. Run `npx firebase apphosting:secrets:set LIMITS_SECRET` and give it a long random text. Do the same for `SITE_PASSWORD`, with the password for the test site.
3. In the console, under App Hosting, create a backend named `car-leads` in `us-central1` from this repository. From then on, every merge to `main` goes online.
4. If the site's address is not the `SITE_ADDRESS` in `apphosting.yaml`, correct it there. Sign-in links use it.
5. Check that the site asks for the password, that a request arrives, and that the site is told the visitor's address (`SENDER_HEADER`).

To open it to shoppers, first do "Before real shoppers see it" in [the spec](docs/SPEC.md) and add email for sign-in links (ticket 5). Turn on backups for Firestore, because consent records must be kept for five years. Delete the test data. Then set `SITE_OPEN` to `on` in `apphosting.yaml`.

Until ticket 5 adds email, sign-in links on the test site are in its log, in the Google Cloud console.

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
- `src/stock`: a dealer's cars for sale, and the bot that picks up to three for a shopper
- `src/matching`: ZIP code and language in, dealers out
- `src/leads`: the leads and their consent records. No other code changes them
- `src/database`: what is kept in Firestore, and `access.ts`, which decides who may see it
- `firestore.rules`, `firestore.indexes.json`: who reaches the database directly (nobody), and what it deletes by itself
- `apphosting.yaml`: how Firebase runs the site
- `database`: the local database and its made-up data
- `src/proxy.ts`: the password in front of a site that is not open yet
- `src/app`: the pages
