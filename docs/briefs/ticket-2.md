# Ticket 2: Questions, scene and budget plan

Model: Sonnet. One thread, one branch, one pull request. Repository: xamalvaro/car-leads (private).

**Read first** (in the repository): PROGRESS.md, GLOSSARY.md, coding-standards.md, docs/SPEC.md, docs/adr, docs/legal-ground-rules.md, docs/design-system.md. Reference for behavior: /mnt/project-files/mockups/looks/lot2.html.

**Build**
- **budgetPlan** module: answers in, plan out, as described in SPEC steps 2 and 3. No screen or database code.
- The six question screens and the plan, in the Parking lot look with the camera scene.
- Copy plan, change one answer, switch language without losing answers.
- Runs beside ticket 3: do not touch the database, sign-in or dealer files.

**Prove it with tests**
- Typing 400 gives $400. Total 600 with insurance and gas unsure never says $600 is for the car.
- Overspent and $150-or-less cases suggest no car and offer no dealer.
- Whole flow in both languages at 320, 390, 768 and 1440 px with phone emulation, by keyboard, and with reduced motion on. No sideways scrolling, buttons at least 44px high.

**Do not**: use real personal data, spend money, send messages to real people, or open the site to the public.

**Done when**: checks pass, and the pull request has evidence, merge danger and "After merging, you need to". Add only your own dated entry to PROGRESS.md.
