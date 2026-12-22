# Ticket 7: Whole-app check before launch

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in the repository): PROGRESS.md, GLOSSARY.md, coding-standards.md, docs/SPEC.md, docs/adr, docs/legal-ground-rules.md.

**Build**
- Use the whole app as a shopper, a dealer and Alvaro, in both languages, at phone and computer sizes. Write numbered findings in docs/qa-findings.md.
- Security review: access rules, form input, secrets, personal data in logs, sign-in links.
- Fix what is wrong. List what could not be tested, and the open "before real shoppers" items from SPEC.

**Prove it with tests**
- Each fixed bug has a test that failed first.
- The security review should run in a separate thread from the fixes, on Opus.

**Do not**: use real personal data, spend money, send messages to real people, or open the site to the public.

**Done when**: checks pass, and the pull request has evidence, merge danger and "After merging, you need to". Add only your own dated entry to PROGRESS.md.
