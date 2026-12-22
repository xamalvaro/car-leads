# Ticket 6: Results and ad spend

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in the repository): PROGRESS.md, GLOSSARY.md, coding-standards.md, docs/SPEC.md, docs/adr, docs/legal-ground-rules.md.

**Build**
- **results** module and Alvaro's page as in SPEC: requests, usable leads, reached, came in, sold, and cost of each, by language and dealer.
- Ad spend typed in by week and language.
- Under 100 leads, say that the close rate is not reliable yet.

**Prove it with tests**
- Counts match hand-worked made-up data, including bad leads, undone statuses and zero leads (no divide-by-zero).
- A dealer cannot open the page.

**Do not**: use real personal data, spend money, send messages to real people, or open the site to the public.

**Done when**: checks pass, and the pull request has evidence, merge danger and "After merging, you need to". Add only your own dated entry to PROGRESS.md.
