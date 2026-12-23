# Glossary

Draft terms, to be confirmed with Alvaro. Use these exact words in specs, code, database columns and screens.

- **Shopper**: a person looking to buy, sell or finance a car. Never call them a "customer"; that is ambiguous with Dealer.
- **Dealer**: a car dealership that receives leads. The paying side.
- **Lead**: one shopper's request plus contact details, captured with a record of their consent.
- **Exclusive lead**: a lead delivered to one dealer only.
- **Shared lead**: a lead delivered to more than one dealer.
- **Consent record**: proof of what the shopper agreed to, when, and the exact wording shown.
- **Lead tracker**: the small tool where a dealer sees the leads we sent and updates them. Never call it a "CRM"; that is the dealer's own system.
- **Lead status**: new, reached, came in, or sold.
- **Insurance** is **seguranza** in Spanish, the word our shoppers use. "Seguro" stays only in "Seguro Social".
- **Budget plan**: the instant result a shopper sees, built from their own numbers. Never call it an estimate, quote or approval.
- **Dealer user**: a person who signs in for one dealer. In the database, a user whose role is dealer.
- **Admin**: Alvaro. Adds and pauses dealers. Has no way to open leads yet; tickets 5 and 6 decide what the results need.
- **Paused dealer**: gets no new leads. Its people can still sign in and see the leads they have.
- **Sign-in link**: the emailed link that signs a user in. Works once, for 15 minutes.
- **Session**: a signed-in browser. Lasts 30 days, or until signing out.
- **Request**: what a shopper asks a dealer for: a call or a visit. A visit is never a booking, the dealer confirms the time.
- **Texted code**: six numbers sent to a mobile phone to confirm it belongs to the shopper.
