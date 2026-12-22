# Ticket 4: ZIP, matching, contact form and consent

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in the repository): PROGRESS.md, GLOSSARY.md, coding-standards.md, docs/SPEC.md, docs/adr, docs/legal-ground-rules.md.

**Build**
- ZIP step, then **matching** (ZIP and language in, dealer out; the longest-waiting dealer wins ties; paused dealers never match).
- Contact form and confirmation as in SPEC steps 4 to 6. Outside the area there is no form.
- **leads** module saves the lead and its consent record together: exact wording, language, dealer name, date and time, form version.
- Spam protection, and a flag on duplicate phone numbers.

**Prove it with tests**
- No lead can exist without a consent record, tested at the database.
- Changing the dealer clears the consent box, and the saved wording names the dealer that was on screen.
- A shopper outside the area cannot submit, even by calling the server directly.

**Do not**: use real personal data, spend money, send messages to real people, or open the site to the public.

**Done when**: checks pass, and the pull request has evidence, merge danger and "After merging, you need to". Add only your own dated entry to PROGRESS.md.
