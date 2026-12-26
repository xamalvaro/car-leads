# Ticket 5: Lead tracker and email alerts

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in the repository): PROGRESS.md, GLOSSARY.md, coding-standards.md, docs/SPEC.md, docs/adr, docs/legal-ground-rules.md, docs/design-system.md.

**Build**
- Dealer's lead list and lead page as in SPEC, designed for a phone first. One tap to change a lead status, and to undo. Show the call or visit request near the top. Show the price range, because the dealer needs it to pick up to 3 cars, best time to call, trade-in, way to pay and the income answers only when the shopper gave them.
- A **one-line summary** at the top of each lead, to read before calling (example in SPEC). Test that skipped answers leave no gap or guess in it.
- "Bad lead" with a reason, and "Asked us to stop", which shows up for Alvaro.
- **notify** module: an email with a link that opens the lead. Keep the shopper's details out of the email itself. In development, write emails to a log.

**Prove it with tests**
- A new lead creates exactly one alert, and a failed email never loses the lead.
- The link in the email opens only for that dealer.
- Every status change records who and when.

**Do not**: use real personal data, spend money, send messages to real people, or open the site to the public.

**Done when**: checks pass, and the pull request has evidence, merge danger and "After merging, you need to". Add only your own dated entry to PROGRESS.md.
