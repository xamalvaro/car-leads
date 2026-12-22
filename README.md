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

To sign in, open http://localhost:3000/en/dealer/sign-in, enter one of these emails, and open the link that appears in the window where `npm run dev` runs. No email is sent.

| Email | Signs in as |
|---|---|
| `admin@example.com` | The admin, who adds and pauses dealers |
| `sample@example.com` | Sample Motors, with two leads |
| `autos@example.com` | Example Autos, with one lead |

## Checks

GitHub runs all of these on every push.

| Command | Checks |
|---|---|
| `npm run typecheck` | Types, and that no translation is missing |
| `npm run lint` | Code mistakes |
| `npm test` | Unit tests, and the access rules and sign-in links in a real database that starts and stops by itself |
| `npm run build`, then `npm run test:browser` | The real pages, in both languages, at 320 and 1280 px |

The first time, the browser tests need `npx playwright install chromium`. In a Claude cloud session it is already there, for the exact Playwright version in `package.json`.

## Settings

`npm run dev` reads these from `.env.development`. A hosted site needs its own values.

| Setting | What it is |
|---|---|
| `DATABASE_URL` | The database address, signing in as `car_leads_app` and never as the owner |
| `SITE_ADDRESS` | The site's own address, used in sign-in links |
| `SIGN_IN_LINKS` | `log` writes sign-in links to the server's log. Never use it on a public site: whoever reads the log can sign in. Ticket 5 adds email |

## Where things are

- `src/words`: every phrase, in English and Spanish
- `src/theme/theme.css`: every color, type and motion value
- `src/cars`: the car drawings and the parking lot
- `src/language`: picking and switching language
- `src/signIn`: sign-in links, sessions and signing out
- `src/dealers`: adding, pausing and listing dealers
- `src/leads`: the leads. No other code changes them
- `src/database`: how the site talks to the database, always as the signed-in person
- `supabase/migrations`: the tables and access rules, in order. Never edit one that a hosted database already has: add a new one
- `database`: the local database and its made-up data
- `src/app`: the pages
