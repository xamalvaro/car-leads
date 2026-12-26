# Glossary

Draft terms, to be confirmed with Alvaro. Use these exact words in specs, code, database columns and screens.

- **Shopper**: a person looking to buy, sell or finance a car. Never call them a "customer"; that is ambiguous with Dealer.
- **Dealer**: a car dealership that receives leads. The paying side.
- **Lead**: one shopper's request plus contact details, captured with a record of their consent.
- **Exclusive lead**: a lead delivered to one dealer only.
- **Shared lead**: a lead delivered to more than one dealer.
- **Consent record**: proof of what the shopper agreed to, when, and the exact wording shown.
- **Lead tracker**: the small tool where a dealer sees the leads we sent and updates them. Never call it a "CRM"; that is the dealer's own system.
- **Lead status**: new, reached, came in, sold, or bad lead with a reason (wrong number, duplicate, not looking for a car).
- **Insurance** is **seguranza** in Spanish, the word our shoppers use. "Seguro" stays only in "Seguro Social".
- **Dealership** stays **dealership** in Spanish ("el dealership"), Alvaro's choice (2026-12-23). Never "concesionario".
- **Dealer user**: a person who signs in for one dealer. In the database, a user whose role is dealer.
- **Admin**: Alvaro. Adds, edits and pauses dealers. Sees how many leads each dealer gets and how long new ones wait, never who the shoppers are.
- **Paused dealer**: gets no new leads. Its people can still sign in and see the leads they have.
- **Sign-in link**: the emailed link that signs a user in. Works once, for 15 minutes.
- **Session**: a signed-in browser. Lasts 30 days, or until signing out. It also ends when the admin takes the person's email off the dealer.
- **Free list**: what to have ready at a dealership, made from the shopper's answers. In code, `list`. Never a score or a promise.
- **Qualify**: what a dealership or lender decides about a loan. Our site only helps a shopper ask.
- **Request**: how a shopper asks to be contacted: a call, a text, an email or a visit. A visit is never a booking, the dealer confirms the time. **Code:** `request` is "visit" for a visit and "call" for everything else; `contactMethod` says how.
- **Last dealer**: the dealer who got a shopper's last request, kept for 90 days under a hash of their number or email. The open page remembers it too, until it is closed or reloaded.
- **Stock**: the cars one dealer has for sale, as in its own car list.
- **Pick**: a car the bot suggests to the salesperson for one lead. Up to three.
- **Offer**: the cars a salesperson checked for one sending, with their prices at that moment. A lead can have several. Not confirmed until someone says that the message left.
