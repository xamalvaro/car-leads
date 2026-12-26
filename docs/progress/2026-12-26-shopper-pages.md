# 2026-12-26: Shopper pages, after a blind test
- Asked by Alvaro: fixes for what people who had never seen the site ran into
- **After sending**: the confirmation says how and where the dealership will reach them (call, text or email, and the visit's day), and gives our email to change or cancel. A second request in the same tab says that it is an extra one. It is not blocked
- **Same dealer again**: a request from a mobile number or email we saw in the last 90 days goes to the same dealer, if that dealer still serves the ZIP code and language. New collection `lastDealers`, whose ID is a keyed hash of the contact (`src/leads/lastDealer.ts`)
- **One question about contact**: call, text, email or a visit. Only a call asks for the best time. Only a visit asks for a day, which can be "I'm not sure yet", and how to confirm it. Email no longer needs a mobile number
- What is saved: `request` is "visit", or "call" for everyone else. For those, "call" now only means "no visit", and `contactMethod` says call, text or email. A visit can have no `visitDay`. Older leads need no change: some asked for a call but chose text or email as the first contact, and they read as that first contact
- **Cash for the whole price** skips the down payment and saves none
- **Before sending**: a summary with a "Change" button on each line, which leads straight back. The text above the consent box is shorter, with the same points. The consent wording is the same. `FORM_VERSION` is 2026-12-26.1
- **A reload** returns to the same step. The tapped answers, the ZIP code and the IDs of the matching dealers are kept in `sessionStorage` until sending or closing the tab. The name, number, email and typed car never are
- Also: the ZIP code screen says about how many questions follow, the next one says that a dealership is taking part, an old connection error goes away, the lists have dots instead of boxes, and some Spanish reads better
- Evidence: unit, database and browser tests, and screenshots at 320, 390 and 1440 px in both languages. The consent box is higher on a phone than before (390 px: 664 to 685 instead of 686. 320 px: 700 to 760 instead of 754 to 778)
- Merge danger: easy to undo. It decides which dealer gets a person's details, so review `src/leads/lastDealer.ts` and `sendRequest` carefully. After merging, `npx firebase deploy --only firestore` turns on the automatic deleting of `lastDealers`. Until then, old ones are ignored but stay
- Not checked: a real phone, a real screen reader, Spanish by a fluent speaker, the wording by a lawyer

## After the second blind test, the same day
- **A double tap** on an optional answer counts once. Before, the second tap took the answer back and the page looked frozen. Taking back an answer given earlier still works
- **Same dealer, other contact**: the server gives the page the ID of the dealer it picked, and the page sends it with the next request (`sentTo`). The server uses it only if that dealer matches the ZIP code and language. It is only in memory, so a reload forgets it
- **"You already sent a request"** also shows on the first page, in place of the introduction. The email to change or cancel now opens with a subject and three lines to complete, with nothing personal filled in
- **"See all your answers"** on the last screen, closed at first, with "Change" on each one. A correction comes straight back, and only asks what it brought up. A new ZIP code replaces the old one only once a dealer serves it
- **The count** is the same on the ZIP code screen and after it: 6. Questions that an answer takes away are skipped over, so it never goes down. A visit has two questions with the number 4
- Outside the area, the button stays and a line says that another ZIP code can be typed
- Words: "Within a week" and "Within a month" (saved as before: `thisWeek`, `thisMonth`), how many cars they send, several Spanish phrases, and "Send my request" as the only button that sends. `FORM_VERSION` is 2026-12-26.2
- Evidence: the double tap check failed on phone and computer before the fix. Unit, database and browser tests, and screenshots at 320, 390 and 1440 px. The consent box is one row lower than before
- Merge danger: easy to undo. `src/leads/lastDealer.ts` decides who gets a person's details, so review it carefully
- Not checked: a real phone, a real mail app, Spanish by a fluent speaker, the wording by a lawyer
