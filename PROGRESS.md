# Progress

## Now
- Runs in: Claude Projects (planner thread plans; other threads build)
- In progress: ticket 1, thread "Build lead site landing page". Look: interactive Parking lot (adr/0003, design-system.md)
- Research done: /mnt/project-files/research/combined-research-report.md
- Next up: tickets 2 and 3 side by side, once the ticket 1 pull request is merged
- Waiting on, before launch: GM's yes, lawyer, brand name, ad spend OK

## Decisions
- What shoppers get: up to 3 cars that fit, with the price in writing, before a visit (Alvaro, 2026-12-23). The dealership picks and sends them. Not to go live before the GM agrees and a lawyer has checked it
- Backend on Firebase (Alvaro, 2026-12-23): adr/0005, which replaces adr/0004
- Look: interactive Parking lot (Alvaro, 2026-12-22): adr/0003, design-system.md
- SPEC.md approved, start building (Alvaro, 2026-12-22)
- The site is centered on "See if you qualify for a car", with a free list of what to bring first (Alvaro, 2026-12-24): adr/0007, docs/progress/2026-12-24-see-if-you-qualify.md. The site itself never says that someone qualifies
- No budget questions and no budget plan (Alvaro, 2026-12-22). Replaces the next line.
- Replaced: Shopper's reward: a personal budget plan from their own numbers plus a what-to-bring checklist, shown before contact details, no prices or loan terms (Alvaro, 2026-12-22). A loan estimate is a later test, after lawyer approval.
- First shoppers: budget-first buyers, English and Spanish. Weaker credit is welcome but never mentioned in ads (Alvaro, 2026-12-22)
- Each ad opens the site in the ad's own language (Alvaro, 2026-12-22). Proposed with it: visible EN/ES switch; language saved on the lead; form, consent and confirmation in that language; results compared by language; Spanish checked by a fluent speaker.
- Own site plus a small lead tracker (Alvaro, 2026-12-22): adr/0002
- Serves many dealerships, not one (Alvaro, 2026-12-22)
- Flat monthly fee, limited data and written consent (Alvaro, 2026-12-22), which no longer names the dealer (Alvaro, 2026-12-22; a lawyer must confirm): adr/0001. Details: legal-ground-rules.md (only those three points are approved; the finer details, including collecting ZIP code, are proposed).
- Launch area: Southern California (Alvaro, 2026-12-22), centered on Riverside, with Moreno Valley covered too (Alvaro, 2026-12-23)
- Warm contact: Alvaro's brother knows the GM of a dealership, first noted as being in Moreno Valley. The dealership looked at on 2026-12-23, Raceway Nissan, is in Riverside, and Alvaro asked to center there. Possible first pilot dealer; the GM has not been asked yet as far as we know.

## What launching in California means (from the legal research, lawyer to confirm)
- Flat monthly fee is the safest pricing, but no California rule expressly allows it. Gate: a California lawyer's written view before any dealer pays.
- Proposed for version one: no specific cars, prices or loan terms on our pages; the confirmation message only says the request was received; pass the dealer the exact vehicle if the shopper named one (CARS Act, in force since 2026-10-01).
- The state privacy law can apply even to a tiny business if half its revenue comes from selling personal data.
- Data broker registration may be needed ($6,000 a year).
- Nobody gets a cut or gift per lead, customer or sale, family and the GM included: California can treat that as unlicensed car sales.
- Suggested path, not yet approved: free pilot first, then a flat monthly fee once a lawyer has checked it.
- Pilot size (modeled): 20-30 usable leads, $1,200-$1,800 in ads, tests contact and visit rates only. About 100 leads, roughly $5,900, gives a useful read on sales.

## Proposed by the research, not yet approved by Alvaro
- Each lead goes to one dealer, with no promise of exclusive territories
- Number to prove first: close rate. About 4-8% is needed, from a model that assumes 60% of leads are valid

## Planning questions
All answered. Alvaro asked Claude to choose the rest (2026-12-22); those choices are listed in SPEC.md and can be changed.

## Log
### 2026-12-26: Admin and sign-in after the blind test
- See docs/progress/2026-12-26-admin-and-sign-in.md
### 2026-12-26: Salesperson pages after the blind test. Of ticket 5, status changes, the summary and "Bad lead" are done; email alerts and "Asked us to stop" are open
- See docs/progress/2026-12-26-sales.md
### 2026-12-26: Shopper pages after the blind test
- See docs/progress/2026-12-26-shopper-pages.md
### 2026-12-25: The bot follows the car they typed
- Done: a named model comes first, then the same kind of car. Typing mistakes and models not in stock are understood (`src/stock/askedCar.ts`, `commonCars.ts`). The salesperson is told when it is outside the range or not in stock
- Why: Alvaro asked for a Camry in the demo and got three SUVs, because the Camry was above the price range and the bot dropped it without a word
- Not checked: the list of common models is Claude's own, and the Spanish needs a fluent speaker
- Merge danger: low, dealer pages and the message only
### 2026-12-25: Password in front of the hosted site
- Done: a hosted site shows nothing without a password until `SITE_OPEN` is `on`, so a test site can run on Firebase before launch. Forgetting the password keeps everyone out
- The database in `car-leads-2b786` exists, and refuses strangers (tried over the internet, 2026-12-25)
- Merge danger: easy to undo, nothing is hosted yet
- Not checked: Firebase App Hosting itself
### 2026-12-24: The car-matching bot
- Asked by Alvaro, to show the dealership's manager. Each lead opens on its own page with up to 3 cars from the dealer's stock. A salesperson checks, swaps and sends them (SPEC, "Car picks", adr/0006)
- Claude's choices, easy to change: which kinds of car suit each use and what counts more (`src/stock/pickCars.ts`), the wording of the message, and that sending uses the salesperson's own phone or email
- Click-through demo, with the bot's real code: /mnt/project-files/mockups/bot-demo
- Not built: getting a dealer's real car list in. It waits for the GM's written permission. Only made-up cars exist, in `database/madeUpStock.mts`
- Notes for ticket 5: the lead page shows what helps to pick cars. The one-line summary, status changes, "Bad lead" and the other answers still have to be added
- Merge danger: easy to undo while there is no hosted database. It opens shoppers' details on a new page, so review `openLead` and `saveOffer` in `src/leads/leads.ts` carefully
- Not checked: opening the texting app on a real phone, screen readers, Spanish by a fluent speaker, the message by a lawyer
### 2026-12-23: The "up to 3 cars that fit" offer
- Asked by Alvaro. The first page leads with the offer, and the last screen before sending repeats it. One new question, the price range, comes after how soon, is optional and is saved on the lead as `priceRange`
- Claude's choices, easy to change: the wording, the four ranges, the place of the question, and "Taxes and government fees are extra" on the first page
- The lowest range is "Less than $15,000", because the likely pilot dealership lists almost nothing under $10,000. The price question and the last screen say that fewer than 3 cars may fit. Claude's suggestion, not yet confirmed by Alvaro, easy to undo
- The made-up dealers now serve Riverside and Moreno Valley
- Taken out by Alvaro after trying it: the time of day for a visit. A visit asks only for a day, and the dealership confirms the time
- Also asked by Alvaro: "dealership" instead of "concesionario" in Spanish, the consent wording included, and "Financiar con el dealership" and "En cash" as ways to pay. No page says "only one dealership" any more; the third promise on the first page is now "You choose how they contact you". Each request still goes to one dealer
- Taken out by Alvaro: the texted code that confirmed a mobile number, with its screen, its settings and all Twilio code. It can be brought back from the history. Numbers are saved unconfirmed, so more wrong or made-up ones will reach dealers. The daily limit per number and the hourly limit per internet address still hold
- Not changed: the English consent wording, and the confirmation, which still only says that the request was received
- Notes for ticket 5: the lead list does not show the price range yet
- Merge danger: easy to undo. The site must not open to the public with this promise before the GM and a lawyer have agreed (SPEC, "Before real shoppers see it")
- Not checked: a real phone, screen readers, Spanish by a fluent speaker
### 2026-12-23: Backend moved to Firebase
- Asked by Alvaro. Dealers, people, leads, consent records, sign-in links, sessions and the spam limits are now in Firestore instead of Postgres. The screens did not change
- The Firebase project is `car-leads-2b786` (Alvaro, 2026-12-25). Not set up yet: hosting. The steps are in the README, "Setting up Firebase"
- Notes for ticket 5: start from `ownDealerOnly` to reach leads. Dealers cannot change a lead's status yet, not even in the database as before. The new lead details are listed in `LeadDocument`
- Merge danger: easy to undo while there is no hosted database. Access to personal data now depends on our own code instead of the database (adr/0005), so review `src/database/access.ts` carefully
- Not checked: a real Firebase project, because none exists yet. That includes the header with the visitor's address and the automatic deleting
### 2026-12-22: No budget steps, road trip on phones, 60 frames a second
- Asked by Alvaro: take out the first six steps, 60 frames a second on phone and computer, and a better background on phones (picked "Road trip" from three mockups)
- Done: picking a car leads straight to the ZIP code. The budget questions, the plan and their code are gone, and a new migration drops their columns. New words for the landing page and "About us"
- How soon and the down payment stay as optional questions (Alvaro, 2026-12-23)
- Waiting for Alvaro: the new "About us" text
- Reloading the page starts over, because nothing the shopper types is kept in the browser's storage
- Speed, on a simulated phone with a processor slowed down four times: 57 to 60 frames a second on every question, against 40 to 59 before. One short hitch of about a tenth of a second when the scene first opens
- Merge danger: easy to undo while there is no hosted database
- Not checked: a real phone, screen readers, Spanish by a fluent speaker
### 2026-12-22: Ticket 4, ZIP code, matching, contact form and consent
- Done: "Find a dealership near me" on the plan, ZIP code, matching, the request as one question per screen in the car scene (call or visit, best time to call, trade-in, way to pay), texted code, confirmation with the car driving away, "About us", footer, and the working name Lot Ready (`src/words/names.ts`). Each lead is saved with its consent record, or not at all: the database itself refuses a lead without one
- Switched off until someone turns them on (README, Settings): the income questions (range, source, for how long) and texted codes. While codes are off, a mobile number is saved as not confirmed
- Claude's choices, easy to change: visits start tomorrow, not today; dealers match only in the shopper's language; five requests a day per number or email and twenty an hour per internet address; "duplicate" compares only with the same dealer's leads, so no dealer learns that a shopper asked another one; contact details stay in the page's memory, never in the browser's storage
- Notes for ticket 5: the lead list does not show the new details yet (request, visit day, best time to call, contact method, car wanted, budget answers, trade-in, way to pay, income answers, `mobile_confirmed`, `duplicate_mobile`). Nobody can read consent records through the site yet
- Merge danger: easy to undo while there is no hosted database. It handles personal data and consent, so review it carefully
- Not checked: real Twilio (tested against made-up answers), real phones, screen readers, Spanish by a fluent speaker, consent wording by a lawyer. The limit per internet address trusts the host to report it: check that when the host is chosen
### 2026-12-22: Ticket 3, dealers, sign-in and access rules
- Done: tables for dealers, users, ZIP codes, languages and leads with access rules in the database; sign-in by link, written to the log for now; dealer page with its leads, a bar graph by lead status and one of leads per week; admin page to add and pause a dealer; local database with made-up data (`npm run db`)
- Evidence: tests run against a real Postgres and in the browser, in both languages at 320, 390, 768, 1024 and 1440 px, by day and by night
- Merge danger: easy to undo, no hosted database and no real data. Access to personal data depends on it, so review it carefully
- Look: "Front office", chosen by Alvaro (2026-12-22) from three mock-ups after the first screens left too much empty space: full window, plain bar graphs at the side, a white work area
- Notes: adr/0004. The dealer's lead list is here already, to read only; ticket 5 adds the lead page, changing a status, "Bad lead" and "Asked us to stop". Leads still lack budget answers, contact method, car wanted, ad source and consent record (ticket 4). Admin cannot read leads; tickets 5 and 6 decide what the results need. Ticket 5 sends the link by email: do it after the page has answered, so the wait does not reveal who is a dealer, and add a daily limit (now five working links at a time)
- Review by a separate session: dealers could not reach each other's leads. It found that a sign-in form sent before scripts load froze the site, and that a look-alike email could have received someone else's link. Both fixed and tested
### 2026-12-22: Ticket 2, questions, moving camera and budget plan
- Done: tapping a car drives it into a scene where the camera moves to the part each question is about. Six questions, the budget plan, copying it and changing one answer. Answers stay in the browser tab, so switching language, reloading and the Back button keep them
- Asked by Alvaro after the first version: no dead space on a computer, so the parking lot now fills the whole window (design-system.md, Layout). Insurance is "seguranza" in Spanish, never "seguro" (GLOSSARY.md, and a test checks it)
- Also asked by Alvaro: a livelier background. Sunny day and Lights at night, with a button in the header that starts from the device's own light or dark setting (design-system.md, Day and night)
- Fixed: an answer given the instant a question appeared could be lost. GitHub's checks found it, and a test now repeats it every time
- Evidence: 62 unit tests and 110 browser tests (both languages at 320, 390, 768, 1024 and 1440 px, by keyboard, with reduced motion and with double-size text). Breaking the budget rules on purpose made the tests fail
- Merge danger: two-way door, nothing is public yet
- Notes: the plan has no "find a dealership" button yet, ticket 4 adds it with the ZIP step (offer it only when the plan's verdict is "enough"). With $150 or less left, the plan also leaves out advice about visiting a dealer. Ticket 4 also adds the car driving away
- Not checked: real phones, screen readers, Spanish by a fluent speaker
### 2026-12-22: Ticket 1, skeleton and landing page
- Done: Next.js app, `/en` and `/es`, `/` follows the browser language, EN/ES switch, words module, theme layer, landing page in the Parking lot look, checks on every push, plan documents copied into `docs/`
- Evidence: 16 unit tests and 8 browser tests (2 languages at 320 and 1280 px). Removing one Spanish phrase stopped the build. Also looked at 390 to 1440 px, sideways phone, reduced motion, high contrast and double-size text
- Merge danger: two-way door, nothing is public yet
- Notes: tapping a car only marks it. Ticket 2 makes it open the next question. No database code yet; ticket 3 starts it
- Not checked: real phones, screen readers, Spanish by a fluent speaker
### 2026-12-22: Interactive Parking lot and Key tags
- Asked by Alvaro: make the top looks feel interactive. Built lot2.html (camera moves around the tapped car) and keys2.html (answers fly onto hooks, tap one to change it)
- Evidence: whole flow, 24 runs (2 looks, 6 widths, 2 languages), 0 findings after fixes. Movement is switched off for people whose device asks for less motion
- Not checked: real phones, slow phones, a shopper review of the interactive versions
- Merge danger: none, mock-ups only
### 2026-12-22: Second shopper review
- Ranking: Parking lot, Key tags, Owner's manual, Road trip, Window sticker, Dashboard, Fill-up, Freeway signs, Envelopes, Toy garage (Claude playing a shopper, no real shoppers)
- Fixed: unsure answers no longer treat the whole budget as car money, no car suggested at $150 a month or less (our own cutoff, to confirm), single answers can be changed, dealership button near the top of the plan, Parking lot asks one question per screen
- Evidence: 60 runs of the whole flow, 0 findings
- Must be true before launch: "Only one dealership near you gets your details", and the lawyer checks the "may pay us" and consent wording
### 2026-12-22: Five more looks from the shopper review
- Done: five new versions on a reworked flow (/mnt/project-files/mockups/looks/flow.js): tappable amounts, "I'm not sure", ZIP before dealer, plan uses every answer, plan can be copied without contact details. Freeway signs phone bug fixed
- Evidence: whole flow run in 60 combinations (5 looks, 6 widths, 2 languages, phone emulation under 700 px), 0 findings
- Not checked: real phones, screen readers, Spanish by a fluent speaker. The ZIP list for the area is a placeholder
- Merge danger: none, mock-ups only
### 2026-12-22: Five looks
- Done: five working versions of the shopper flow, English and Spanish. Source: /mnt/project-files/mockups/looks/
- Evidence: whole flow run in 50 combinations (5 looks, 5 widths from 320 to 1440 px, 2 languages): no clipped text, sums and form checks correct
- Not checked: real phones, screen readers, night version, Spanish by a fluent speaker
- Merge danger: none, mock-ups only
### 2026-12-22: First plan and mock-up
- Done: SPEC.md with seven draft tickets, 15 mock-up screens in English and Spanish
- Evidence: screens viewed after publishing, no clipped text, links between screens checked
- Merge danger: none, nothing built
### 2026-12-22: Planning started
- Done: glossary draft and this log. No code or repository yet.
- Merge danger: none, documents only
