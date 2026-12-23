# Car leads

A site where shoppers in Southern California work out a car budget, in English or Spanish, and ask a dealer to contact them. Start with [PROGRESS.md](PROGRESS.md), then [the spec](docs/SPEC.md), [glossary](GLOSSARY.md) and [coding standards](coding-standards.md).

## Run it

Needs Node 22.18 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000.

The dealer and admin pages also need the database. Start it in a second window and leave it open:

```
npm run db
```

It is a real Postgres that lives only on your computer. Every start begins again with the same made-up dealers, people and leads.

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
| `npm test` | Unit tests, and the access rules and sign-in links in a real database that starts and stops by itself |
| `npm run build`, then `npm run test:browser` | The real pages, in both languages, at 320, 390, 768, 1024 and 1440 px |

The first time, the browser tests need `npx playwright install chromium`. In a Claude cloud session it is already there, for the exact Playwright version in `package.json`.

## Settings

`npm run dev` reads these from `.env.development`. A hosted site needs its own values.

| Setting | What it is |
|---|---|
| `DATABASE_URL` | The database address, signing in as `car_leads_app` and never as the owner. Its password opens every lead, so keep it secret. Unless the database is on this computer, it must end in `sslmode=verify-full`, with the host's certificate if it uses its own (Supabase does) |
| `SITE_ADDRESS` | The site's own address, used in sign-in links |
| `PHONE_CODES` | How shoppers' mobile numbers are confirmed. `off`, which it is when missing, saves them unconfirmed. `twilio` texts a code. `log` writes the code to the server's log instead: never use it on a public site |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE` | Only for `twilio`. From the Twilio console; keep the token secret. The service is a Verify service, its ID starts with `VA`, with codes of 6 digits |
| `INCOME_QUESTION` | `on` asks shoppers optional questions about income: how much, from where and for how long. Keep it off until the GM and a lawyer agree |
| `SIGN_IN_LINKS` | `log` writes sign-in links to the server's log. Never use it on a public site: whoever reads the log can sign in. Ticket 5 adds email |

## Setting up a hosted database

Not done yet. When there is one, its owner does this once:

1. Apply everything in `supabase/migrations`, in order. Never run `database/seed.sql` there.
2. Let the site sign in: `alter role car_leads_app login password '…'`, with a new long password.
3. Add the admin: `insert into app.users (email, role) values ('…', 'admin')`.
4. Turn on "Enforce SSL" in Supabase.

## Where things are

- `src/words`: every phrase, in English and Spanish. The site's name, contact email and footer link are in `names.ts`
- `src/theme/theme.css`: every color, type and motion value
- `src/shopper`: the six questions, the plan, asking for a dealer, and "About us"
- `src/budgetPlan`: works out the plan from the answers, with no screen code
- `src/cars`: the car drawings, the parking lot and the scene with the moving camera
- `src/money`: reading and writing dollar amounts
- `src/language`: picking and switching language
- `src/signIn`: sign-in links, sessions and signing out
- `src/dealers`: adding, pausing and listing dealers
- `src/office`: the frame of the dealer, admin and sign-in screens
- `src/matching`: ZIP code and language in, dealers out
- `src/phoneCodes`: texting a code and checking it. Only this knows about Twilio
- `src/leads`: the leads and their consent records. No other code changes them
- `src/database`: how the site talks to the database, always as the signed-in person
- `supabase/migrations`: the tables and access rules, in order. Never edit one that a hosted database already has: add a new one
- `database`: the local database and its made-up data
- `src/app`: the pages
