# 2026-12-24: "See if you qualify", with a free list first
- Asked by Alvaro, who picked version 2 of two click-through versions (project files, mockups/qualify). See adr/0007 and the SPEC's shopper flow
- Done: new landing page, the free list (`src/shopper/freeList.ts`), a new order of questions, new words around "qualify" in both languages, and new consent wording that names "my answers and contact details". `FORM_VERSION` is now 2026-12-24.1
- The four parked cars on the landing page, and the car flying in from them, are gone. They are in the history
- Income answers are kept only for shoppers who may need a dealership loan, on the server too. The questions are still switched off
- On phones the road trip now goes home, bank, gas station, beach, diner, park, post office, car lot, to follow the new order
- Merge danger: easy to undo. The site must not open to the public before the GM and a lawyer have agreed (SPEC, "Before real shoppers see it")
- Not checked: a real phone, screen readers, Spanish by a fluent speaker, the wording by a lawyer
