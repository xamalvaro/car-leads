# Car leads

A site where shoppers in Southern California work out a car budget, in English or Spanish, and ask a dealer to contact them. Start with [PROGRESS.md](PROGRESS.md), then [the spec](docs/SPEC.md), [glossary](GLOSSARY.md) and [coding standards](coding-standards.md).

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000.

## Checks

GitHub runs all of these on every push.

| Command | Checks |
|---|---|
| `npm run typecheck` | Types, and that no translation is missing |
| `npm run lint` | Code mistakes |
| `npm test` | Unit tests |
| `npm run build`, then `npm run test:browser` | The real pages, in both languages, at 320, 390, 768, 1024 and 1440 px |

The first time, the browser tests need `npx playwright install chromium`. In a Claude cloud session it is already there, for the exact Playwright version in `package.json`.

## Where things are

- `src/words`: every phrase, in English and Spanish
- `src/theme/theme.css`: every color, type and motion value
- `src/shopper`: the six questions and the plan screen
- `src/budgetPlan`: works out the plan from the answers, with no screen code
- `src/cars`: the car drawings, the parking lot and the scene with the moving camera
- `src/money`: reading and writing dollar amounts
- `src/language`: picking and switching language
- `src/app`: the pages
