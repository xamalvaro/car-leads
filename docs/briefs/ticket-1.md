# Ticket 1: Skeleton

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in /mnt/project-files/plan/): SPEC.md, GLOSSARY.md, coding-standards.md, design-system.md, adr/, legal-ground-rules.md.

**Build**
- TypeScript and Next.js app with `/en` and `/es`. `/` follows the browser language. A visible EN/ES switch keeps the current page.
- The words module, where a missing translation fails the build.
- Landing page in the Parking lot look from design-system.md: headline, four parked cars, text. Keep colors, type and motion values in one theme layer. The camera scene comes in ticket 2.
- Automatic checks on every push: types, lint, unit tests, one browser test per language at 320 px and 1280 px.
- Copy the plan documents into the repository: GLOSSARY.md, PROGRESS.md, coding-standards.md, docs/design-system.md, docs/adr, docs/SPEC.md, docs/legal-ground-rules.md, docs/briefs.

**Do not**: create paid accounts, connect a live database, deploy to a public address, run ads, or use real personal data. Note current hosting and database costs in the pull request, and say what Alvaro must set up.

**Done when**: all checks pass in the pull request, and its summary has screenshots, merge danger and "After merging, you need to".
