# Ticket 3: Dealers, sign-in and access rules

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in the repository): PROGRESS.md, GLOSSARY.md, coding-standards.md, docs/SPEC.md, docs/adr, docs/legal-ground-rules.md.

**Build**
- Tables for dealers, dealer users, ZIP codes served, languages spoken and leads, with access rules in the database.
- Sign-in by emailed link, no password. In development the link is shown in the log, not sent.
- Alvaro's admin role: add or pause a dealer.
- Made-up seed data: two dealers. Use a local database unless Alvaro has set up a hosted one.
- Runs beside ticket 2: do not touch the question or plan files.

**Prove it with tests**
- Signed in as dealer A, reading or changing dealer B's leads fails at the database.
- A signed-out visitor can read nothing.
- A used or expired link does not work.

**Do not**: use real personal data, spend money, send messages to real people, or open the site to the public.

**Done when**: checks pass, and the pull request has evidence, merge danger and "After merging, you need to". Add only your own dated entry to PROGRESS.md.
