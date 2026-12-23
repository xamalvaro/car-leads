# Ticket 4: ZIP, matching, contact form and consent

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in the repository): PROGRESS.md, GLOSSARY.md, coding-standards.md, docs/SPEC.md, docs/adr, docs/legal-ground-rules.md.

**Build**
- ZIP step, then **matching** (ZIP and language in, dealer out; the longest-waiting dealer wins ties; paused dealers never match).
- "Find a dealership near me" button on the plan, shown only when the plan's verdict is "enough".
- Request questions, one per screen in the car scene, and confirmation as in SPEC steps 4 to 6. After the request is sent, the car drives away (skipped with reduced motion). Outside the area there is no form.
- **Call or visit**: the shopper picks "Call me" or "I'd like to visit" (day in the next seven, plus morning, afternoon or evening). Saved on the lead. Word it as a request the dealership will confirm, never as a booked appointment. "Call me" needs a mobile number.
- **Phone confirmation**: a texted code through Twilio Verify, checked on the server before a lead with a mobile number is saved. Keep Twilio behind one small module, with a fake sender for development and tests. It is off by default because there is no Twilio account yet; while off, the form works without it. Keys are server settings, never in the repository. Limit codes per number and per visitor, so nobody can run up the bill.
- **Income range**: optional, tappable, with "I'd rather not say". Put it behind one server-side setting that is off by default. Alvaro wants the question; it turns on only after the GM and a lawyer agree.
- **Best time to call** (only after "Call me"), **trade-in** and **way to pay**: optional, tappable. **Income source and for how long**: optional, behind the same setting as the income range (added by Alvaro, 2026-12-22).
- **Footer** on the shopper pages: a small link to https://alvaroscustomsoftware.com, in both languages. It also links to the "about us" page and to "Dealerships we work with", a public list of the names of every dealer who isn't paused (Alvaro, 2026-12-22).
- **Working name**: replace the "[Brand name]" placeholder with Lot Ready, kept in one place so it can change with one edit.
- **About us** page in both languages, using the text in docs/about-us.md.
- **leads** module saves the lead and its consent record together: exact wording, language, dealer name, date and time, form version.
- Spam protection, and a flag on duplicate phone numbers.

**Prove it with tests**
- No lead can exist without a consent record, tested at the database.
- The consent line says "a dealership near me". The saved wording is the one that was on screen, and the record also keeps the name of the dealer who got the lead.
- A shopper outside the area cannot submit, even by calling the server directly.
- With the income setting off, the question is not shown, and an income value sent straight to the server is not saved. With it on, skipping it never blocks the request.
- A visit request without a day and time of day, or with a day outside the next seven, is refused with a clear message in both languages.
- With phone confirmation on, a wrong, old or missing code cannot create a lead, even by calling the server directly. Too many code requests are refused. A shopper who gives only an email is not asked for a code.

**Do not**: build the stronger reason to share details (still open, see SPEC), use real personal data, spend money, send messages to real people, or open the site to the public.

**Done when**: checks pass, and the pull request has evidence, merge danger and "After merging, you need to". Add only your own dated entry to PROGRESS.md.
