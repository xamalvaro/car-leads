# 2026-12-26: Admin and sign-in pages, after the blind test
- Sign-in: a link in the footer of every public page, a "We can't find that page" page in the site's look, and addresses without a language, such as `/login` or `/admin`, go to the same one in the browser's language (`src/proxy.ts`). Whoever is signed in skips the sign-in page. A used or old link says so when it opens, and opening a working one still does not use it up. After asking for a link, the typed email is shown and can be corrected
- Admin: leads this week, still new and the longest wait for each dealer, with totals (`src/leads/leadCounts.ts`). Only numbers and times leave the database
- Admin: "Edit" for name, emails, ZIP codes and languages. A save sends only what changed. An email that is taken off loses its sessions and links in the same step
- Admin: before a pause or an edit that leaves ZIP codes with no active dealer, the page names them and asks once more. The graph shows the first eight and opens the rest, and ZIP codes that only paused dealers serve are listed
- Claude's choices, easy to change: a warning for a name that exists also when editing; "or more" for a wait when a dealer has over 200 new leads; ZIP codes and languages share one column
- Evidence: `accessRules.test.ts`, `signInLinks.test.ts`, `newDealer.test.ts`, `proxy.test.ts` and `dealers.spec.ts`
- Merge danger: easy to undo, no saved field changed. Review `changeDealer` in `src/dealers/dealers.ts` and `accessOf` in `src/signIn/signIn.ts` carefully, because they decide who can open shoppers' details
- Not checked: a real phone, screen readers, the hosted site, Spanish by a fluent speaker
