# Coding standards

The rules shared by all of Alvaro's projects are in `standards.md`. This file adds the rules for this repo, and wins where the two differ.

Draft for Alvaro to read and own.

- TypeScript strict. No `any`.
- Use GLOSSARY.md words in names, columns and screens.
- Money is whole dollars from the shopper, stored as integers.
- Every phrase lives in the words module in English and Spanish. A missing one fails the build.
- Only the leads module writes leads. A lead and its consent record are saved together or not at all.
- Dealer access rules live in `src/database/access.ts`, not only on the screen, and each has a test. Firestore itself refuses everyone but our server.
- No Social Security number, credit score, bank detail or loan term, in code or test data. A car's price is only for the dealer who sells it: it shows on the dealer's pages, never on a shopper's (adr/0006). Cars in code and tests are made up.
- Test data is made up: 555 phone numbers and example.com addresses.
- No secrets in the repository.
- Test behavior from outside. Do not test that a constant equals itself.
