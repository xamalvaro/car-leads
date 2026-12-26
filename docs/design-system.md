# Design system: Parking lot
Reference build, in the project files: mockups/looks/lot2.html (made by mk3.py, with flow.js and flow.css). Match how it behaves, but do not copy its code structure.

## Colors
| Role | Value |
|---|---|
| Asphalt, background of pages without a sky | #4a515c, at night #171c48 |
| Panel, painted lines | #ffffff |
| Text on white | #262b33 |
| Curb yellow: selected answers, language switch, panel edge | #ffd338 |
| Green: main buttons, progress | #0b7a5c |
| Error text | #b3001b |
| Family, work, school, errands car | #e2553d, #3f8fd9, #ffd338, #35b48e |

### Day and night
Sunny day and Lights at night (Alvaro, 2026-12-22). The page starts with the device's light or dark setting, and a button in the header switches it. The choice is remembered on that device.

| Role | Day | Night |
|---|---|---|
| Sky, top to bottom | #5cc0f2, #a9e0fb, #dff4fd | #0f1440, #2a2a78, #5a44a8 |
| Text on the sky and the wall | #1d2b45 | #ffffff |
| Wall, light and dark | #fdf0da, #f3cfa4 | #3a4aa3, #2f3d8d |
| Ground | #59606b | #171c48 |
| Hills, far and near, and palms | #8fb98a, #e0b659, #3f7d4f | #2b2f7a, #232766, #0f1238 |
| Only by day or by night | Sun #ffd338 | Moon and stars #fdf3cf, string lights #ffe7a3 |

- Panels stay white at night. Cars keep their colors.
- A page gets the sky by putting `data-under-sky` on its `main`. Other pages stay on asphalt.

## Type
Rubik. Headings 800, buttons 700, body 400 at 17px. Smallest text 16px, except amounts drawn on the car.

## Shape and depth
Flat color, 6px corners, 2px borders. No soft shadows apart from the one under a car.

## Motion
- Leaving after the request is sent: 1.6s. Camera move: 750ms. Answer appears on the car: 620ms, then the next question.
- One thing stands beside the car for each question, like something seen at a dealership (Alvaro's picks, 2026-12-22):
  - How soon: this month's calendar. The days they have left turn yellow.
  - Price range: a yellow price tag on a stand, with the range they pick.
  - Down payment: cash on the curb, one bundle for every $500, up to six.
  - How to contact them first: a phone that shows a call, a text or an email, or the calendar for a visit, which then marks the day picked.
  - Time of day: a street clock. How to confirm a visit: the phone again.
  - Trade-in: the camera moves back to a second car driving in, with its own window sticker.
  - Way to pay: bills, a dealership, a bank or a question mark. Income: a pay slip that fills in.
  - Name: a parking sign that spells the first name as it is typed.
- On a computer the camera stops at each of these. On a phone the car drives to a new place (Layout). After the request is sent, the cash is gone and the car drives away.
- Aim for 60 frames a second (Alvaro, 2026-12-22). What moves is a whole layer, moved with `transform`. Never move something inside a large drawing: a phone then draws all of it again for every frame.
- With reduced motion on, skip the waiting.
- The scene is hidden from screen readers. Every answer is a real button.

## Layout
- Under 900px: a **road trip** (Alvaro's pick from three mockups, 2026-12-22). The scene reaches from the top of the screen, behind the header, to the curb. The question is a white card on the road below it.
  - The car drives to a new place for each part: home, bank, gas station, beach, diner, park, post office, and the car lot at sunset. `src/cars/RoadTrip.tsx` says which step is where, and `src/cars/places.tsx` draws them.
  - The scene is lower where there is a long form to fill in.
  - Landing page: a car at home, with the headline and the one button on the card (adr/0007).
- 900px and up: the parking lot fills the whole window, with no empty margins (Alvaro, 2026-12-22).
  - Landing page: a car in its street, with the headline and the one button on the sign (adr/0007).
  - Questions: the street fills the window. The question is a white sign on a post at the right, and the camera centers on the space left of it.
- Free list: small tags above each question fill in curb yellow as its parts are answered. The list itself has a small yellow dot per thing to bring, never an empty box, which looks like something to tick.
- The footer is the last strip of the street, inside the window when the page is short.
- Side margin on a computer: `--window-edge`, 24 to 96px.
- Works from 320px wide. Buttons at least 44px high.

## Dealer and admin screens: "Front office"
- Same colors and cars, but a white work area for reading and typing. Built from `src/office`.
- They fill the window. From 900px: graphs on the left, the work on the right. Below that, the first graph sits on top.
- Plain bar graphs, one green, no cars: Alvaro's choice over parking bays (2026-12-22).
- The first graph also picks what the list shows. The chosen bar has a curb yellow background.
- The graph of leads per week shows only from 900px, so that on a phone the leads come first.
- Lists are tables where all columns fit, and cards where they do not.
- Signed-out screens: a parked car on one side, the form on the other.

## Still open
Final brand name (Lot Ready for now), Spanish checked by a fluent speaker, speed on a real phone.
