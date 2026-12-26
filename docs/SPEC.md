# Spec: car lead site and lead tracker, version one

Status: approved by Alvaro 2026-12-22. Shopper flow updated the same day after two simulated shopper reviews. Look: [design-system.md](design-system.md). Words follow [GLOSSARY.md](../GLOSSARY.md). Legal limits: [legal-ground-rules.md](legal-ground-rules.md).

## Goal
Prove, with one pilot dealer in Riverside, that our leads get reached, visit and buy at a cost a dealer would pay for.

## Decided by Alvaro
- Own lead site plus a small lead tracker, serving many dealers.
- Shoppers in Southern California, English and Spanish. Each ad opens the site in its own language.
- No budget questions and no budget plan: "there is no reason for them to figure out their budget before buying the car" (Alvaro, 2026-12-22). This replaces the plan that ticket 2 built. What the car is for stays as the start, and how soon and the down payment stay as questions they can skip (Alvaro, 2026-12-23).
- The site is centered on **"See if you qualify for a car"** (Alvaro, 2026-12-24). Of two versions, Alvaro picked the one that first gives a free list of what to bring, before asking for a name or number: adr/0007.
- **Our site never says that someone qualifies, is approved or is prequalified.** Nobody has checked. Only a dealership or lender can say it (Claude's rule, from the legal research; a test guards the words).
- What the dealership sends: **up to 3 cars that fit, with the price in writing, before a visit** (Alvaro, 2026-12-23). The dealership checks and sends them. Shoppers' pages never show a car or a price.
- A bot suggests those cars to the salesperson, never straight to the shopper (Alvaro, 2026-12-24). See "Car picks".
- Shoppers' pages say "a dealership near you", never "only one dealership", so we don't seem to work with just one (Alvaro, 2026-12-23). Each request still goes to one dealer.
- Same flat monthly fee for every dealer, limited data, written consent. The consent line says "a dealership near me", without the name (Alvaro, 2026-12-22).

- Contact step lets the shopper ask for a call or a visit (Alvaro, 2026-12-23).
- Contact step can ask an income range, instead of a driver's license question (Alvaro, 2026-12-23). Built switched off until the GM and a lawyer agree.
- Contact step also asks about a car to trade in, how the shopper plans to pay, the best time to call, and where their income comes from and for how long (Alvaro, 2026-12-22). All optional. The income one is built switched off, together with the income range.
- Alvaro's business, alvaroscustomsoftware.com, appears as a footer link, not as the site's brand (Alvaro, 2026-12-23).
- Working name: **Lot Ready**. It may change, so it lives in one place in the code (Alvaro, 2026-12-23). Name and web address availability not checked.
- The "about us" text and contact email are in [about-us.md](about-us.md) (Alvaro, 2026-12-23).
- Mobile numbers are not confirmed: no texted code (Alvaro, 2026-12-23). This replaces the earlier choice of Twilio Verify, which may refuse lead services. A wrong number is caught by the dealer, with "Bad lead".

## Chosen by Claude because Alvaro asked for help (all can be changed)
| Question | Choice | Why |
|---|---|---|
| Who picks the dealer? | The site does: the matching dealer who has waited longest for a lead. A repeat request within 90 days from the same number or email, or any other from the same open page, goes to the same dealer, if it still matches. The shopper sees "a dealership near you", and names only in the footer's list of dealerships we work with (Alvaro, 2026-12-22). | Fair when every dealer pays the same, and the consent record keeps the name of the dealer who got the request. |
| How does the dealer get a lead? | Email with a link that opens that lead. Text alerts once the sender registration is done. | Works on day one, no new habit to learn. |
| How do dealers sign in? | A link sent to their email, no password. Linked from the footer of every public page. | Less friction, no passwords to protect. |
| Which area first? | Riverside, with Moreno Valley covered too (Alvaro, 2026-12-23). The ZIP codes are set for each dealer on the admin page. Others see a "not in your area yet" message, and no contact form. | One pilot dealer can only serve nearby shoppers. |
| First ad test? | Cap of $1,500, split evenly between English and Spanish. | About 25 usable leads in the model. Enough to test contact and visits, too few to prove sales or name a winning language. |
| Pilot price? | Free for the pilot. | No results to sell yet. |

No ad money is spent without Alvaro's separate OK.

## Shopper flow
1. **Landing** at `/en` or `/es`. EN/ES switch always visible. `/` uses the browser language.
   "See if you qualify for a car", the free list, one button, what dealerships usually look at, and that we are not a lender.
2. **Free list**, for everyone, wherever they live: what the car is for, then way to pay, income questions (switched off for now), down payment and trade-in, all optional except the first. Then the list: what to have ready, from their answers. It can be copied. It says what to bring and ask, never how likely a yes is, and that nobody has approved them or checked their credit.
   - Someone who pays cash or uses their own bank is not asked about income, and none is kept for them. They see "Ask a dealership for cars" instead of "Ask a dealership if I qualify". Someone who pays cash for the whole price is not asked for a down payment either.
3. **ZIP code**, before any contact details. Outside the area there is no contact form, and the list still stands. It says about how many steps come next, the same number as the count on the next screen. Outside the area, another ZIP code can be typed right there.
4. **Request**, one question per screen in the car scene, answered by tapping (Alvaro, 2026-12-22): the price range they have in mind, how soon they need a car, a call or a visit, best time to call or the visit's day, preferred contact method, then name and mobile or email to match the contact method, and the car they want (optional). The last screen says what happens next, that this is not a credit application and gives nobody permission to check their credit, and has the consent box, which starts unticked. No step names the dealer. Optional questions can be skipped.
   - **How to contact them**, one question: call me, text me, email me, or I'd like to visit. A visit asks for a day in the next seven, or "not sure yet", and how to confirm it. The time of day is not asked: Alvaro found it redundant (2026-12-23). It is a request, not a booking.
   - **Mobile number**: checked only for its form, ten digits. Someone who chooses email gives no number.
   - **Summary**: the last screen shows name, number or email, and day or best time, each with "Change". "See all your answers" opens the rest: what the car is for, way to pay, down payment, trade-in, price range, how soon, the car in mind and the ZIP code, each with "Change", and "Skipped" where there is no answer.
   - **After a reload**: tapped answers and the ZIP code stay in that browser tab until sending. Name, number, email and the typed car are never kept.
   - **Best time to call**: morning, afternoon or evening, only after "Call me".
   - **Trade-in**: yes and paid off, yes and still owing, or no. We never set or suggest its price.
   - **How soon** and **down payment**: optional, so the dealership can get ready. We never judge or add up the numbers.
   - **Price range**: optional, one tap, in four ranges, from "Less than $15,000" to "$30,000 or more". The page says that the dealership sends up to 3 cars that fit, and in some ranges may send fewer. A hint for the dealership when it picks the cars. It never changes the dealer match, and is not the old budget steps.
   - **Way to pay**: cash, a dealership loan, their own bank, or not sure. It is what they plan, not an application.
   - **Income range**: monthly income before tax, in tappable ranges, with "I'd rather not say". It never changes the dealer match or whether the shopper can send the request. While switched off it is neither shown nor saved.
   - **Income source**: a job, their own business or somewhere else, then for how long. Same switch and same rules as the range. "Somewhere else" on purpose does not ask about benefits or support payments.
5. **Confirmation**: only says the request was received, that a dealership near them will be in touch, and that nothing is approved yet. It repeats how and where they will be contacted, and gives the email to change or cancel, which opens with a subject and lines to complete. Someone who goes back to the first page sees there that they already sent a request, and again before sending another. No vehicle or price details.

Language, every answer and the ad that brought them are saved on the lead. All text, consent included, exists in both languages. A fluent Spanish speaker checks it before launch.

## Lead tracker (dealer)
- List of our leads for that dealer only, newest first, with language, what the car is for, how soon, price range, down payment, contact details, call or visit request, best time to call, trade-in, way to pay, and the income answers if given.
- Each lead opens with a one-line summary to read before calling (Alvaro, 2026-12-22), such as "Family car, $15,000 to $19,999, $2,000 down, needs it this week, paid-off trade-in, call in the evening, speaks Spanish." It uses only what the shopper told us, and leaves out what they skipped.
- Lead status: new, reached, came in, sold. One tap to change, and to undo. A change is refused if someone else changed the lead first. Calls are recorded, and other leads from the same number or email are linked. The list sorts by newest or most urgent. A lead waits for its first answer until someone calls, even without reaching them, or says that a message with cars was sent. Its status does not change by itself for that. A visit day that passed without an answer comes first.
- "Bad lead" with a reason: wrong number, duplicate, not looking for a car.
- "Asked us to stop" flags an opt-out, which reaches Alvaro.

## Car picks (dealer)
- Opening a lead shows up to 3 cars from the dealer's own stock. The bot only looks at what the car is for, the price range and the car they typed. It never sees a name, language, ZIP code or income.
- Someone who names a car gets that model first, then the same kind of car: a Camry brings sedans, not SUVs, whatever the car is for (Alvaro, 2026-12-25). Small typing mistakes are fine.
- The one car it may pick outside the price range is the model they named, the nearest one, up to $5,000 outside (Claude's limit, can be changed). The page tells the salesperson. If it costs more than the range, the message says so.
- The page also says when the model is not in stock, or when the bot can't tell which car they typed.
- It never picks any other car outside the price range, or of an unsuitable kind, to fill up the three. When fewer fit, the page says so.
- Each car links to its own page on the dealer's website, with the photos, for the salesperson and in the shopper's message (Alvaro, 2026-12-25). We don't copy the photos.
- The salesperson ticks each car as here and priced right, corrects a price, swaps a car, takes one out or adds one from the whole stock.
- "Send" opens the salesperson's own texting or email app with the message written in the shopper's language, then asks "Did you send it?". Every sending is kept, and cars already sent are not picked again. Our site sends nothing itself.
- The dealer's car list comes from them, and only with their written permission. How it arrives is not built yet.

## Results (Alvaro)
- Ad spend typed in by hand, by week and language.
- Requests, usable leads, reached, came in, sold, and cost of each, by language and dealer.
- Add, edit or pause a dealer. Built: leads since Monday, leads waiting for a first answer and the longest wait for each dealer. A wait of more than a day stands out. See opt-outs.

## Pilot targets (Claude's guesses, to compare against)
Usable leads at $60 or less each, at least half reached, at least one in five coming in. Fewer than about 100 leads cannot give a reliable close rate.

## Open: waiting for Alvaro
- A shorter form. Suggested in the advertising plan, not decided.

## Not in version one
Vehicle listings or prices for shoppers, loan or trade-in estimates, credit applications, Social Security numbers, payments and billing, automated texting to shoppers, AI calls, links to dealers' own systems, leads from other sources, other regions, a phone app.

## Module shape
- **matching**: ZIP and language in, dealer out.
- **leads**: create, change status, opt out. The only code that writes leads. Saves the consent record in the same step as the lead.
- **notify**: tells a dealer about a lead. Hides email or text details.
- **results**: counts and costs.
- **words**: every phrase in English and Spanish; a missing translation fails the build.

Proposed tools: TypeScript, Next.js, Firestore on Firebase (Alvaro, 2026-12-23), hosted on Firebase App Hosting. Costs and plan limits get checked in ticket 1.

## Rules the checks must enforce
- A dealer can never open another dealer's lead (test at the database).
- No lead without a consent record: exact wording, language, dealer name, date and time, form version. Kept five years.
- Nothing asks for or stores a Social Security number, credit score or bank detail.
- Works from 320 px wide, by keyboard, in both languages.
- Spam protection on the form, and duplicate phone numbers flagged.

## Before real shoppers see it
- [ ] The Riverside GM agrees to the pilot
- [ ] The GM agrees to the offer on the first page: up to 3 cars that fit, with the price in writing, before a visit, in the shopper's language. Also agreed: how fast, and what to tell the shopper when nothing fits
- [ ] The GM agrees to tell each shopper who asks whether they qualify, and how
- [ ] A California lawyer checks "See if you qualify" and everything around it in both languages, and says whether sending these requests makes us a loan broker or brings in fair-lending rules (Regulation B covers some who refer people to lenders)
- [ ] A California lawyer checks the offer's wording in both languages, including "Taxes and government fees are extra"
- [ ] The dealer has given written permission to use its car list, and a lawyer has checked the car picks and the message they fill in
- [ ] A California lawyer checks consent wording, the free pilot, the flat fee and data broker registration
- [ ] The "a dealership near you gets your details" and "may pay us" lines are true and checked by the lawyer
- [ ] The GM and a lawyer agree to the income questions, or they stay switched off
- [ ] Privacy policy published
- [ ] Final brand name and web address chosen and checked as available (Lot Ready is only the working name)
- [ ] A lawyer has confirmed the consent line may leave out the dealer's name and "sold to"
- [ ] Each dealership has agreed to be named on the public list
- [ ] alvaroscustomsoftware.com is live, so the footer link works, and the contact email is read by someone
- [ ] "About us" checked by the lawyer, and its Spanish by a fluent speaker
- [ ] Alvaro OKs the ad spend

## Draft tickets (one thread each)
| # | Ticket | Depends on | Risk |
|---|---|---|---|
| 1 | Skeleton: repo, database, automatic checks, deploy, English and Spanish landing | none | Easy to undo |
| 2 | Questions and budget plan (since removed) | 1 | Easy to undo |
| 3 | Dealers, sign-in, access rules | 1 | Personal data: careful review |
| 4 | Contact form, matching, consent record, confirmation | 2, 3 | Personal data: careful review |
| 5 | Lead tracker and dealer email alerts | 4 | Sends email: careful review |
| 6 | Results page and ad spend | 5 | Easy to undo |
| 7 | Whole-app test in both languages, security review, fixes | 6 | Gate before launch |

Waves: 1, then 2 and 3 together, then 4, 5, 6 and 7 in order.
