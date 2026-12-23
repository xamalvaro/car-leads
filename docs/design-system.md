# Design system: Parking lot
Reference build, in the project files: mockups/looks/lot2.html (made by mk3.py, with flow.js and flow.css). Match how it behaves, but do not copy its code structure.

## Colors
| Role | Value |
|---|---|
| Asphalt, page background | #4a515c |
| Scene wall, light and dark | #6f7986, #626c79 |
| Scene ground | #3b424c |
| Panel, painted lines | #ffffff |
| Text on white | #262b33 |
| Curb yellow: selected answers, language switch, panel edge | #ffd338 |
| Green: main buttons, progress, plan number | #0b7a5c |
| Error text | #b3001b |
| Family, work, school, errands car | #e2553d, #3f8fd9, #ffd338, #35b48e |

## Type
Rubik. Headings 800, buttons 700, body 400 at 17px. Smallest text 16px, except amounts drawn on the car.

## Shape and depth
Flat color, 6px corners, 2px borders. No soft shadows apart from the one under a car.

## Motion
- Tapped car flies in: 520ms. Camera move: 750ms. Answer appears on the car: 620ms, then the next question.
- Camera stops: total on the window, insurance on the front fender, gas on the fuel cap, down payment on the door, timing on the headlights. After the request is sent, the car drives away.
- With reduced motion on, skip the waiting and the flying car.
- The scene is hidden from screen readers. Every answer is a real button.

## Layout
- Under 900px: scene above the questions, 158px high (132px on the plan, 92px on the contact form).
- 900px and up: scene on the left and stays in view, questions on the right.
- Works from 320px wide. Buttons at least 44px high.

## Dealer and admin screens: "Front office"
- Same colors and cars, but a white work area for reading and typing. Built from `src/office`.
- They fill the window. From 900px: side panel with parking bays on the left, the work on the right. Below that, the bays sit on top.
- A bay is a lead status with its count. Tapping one shows only those leads. The chosen bay is curb yellow.
- Lists are tables where all columns fit, and cards where they do not.
- Signed-out screens: a parked car on one side, the form on the other.

## Still open
Night version, brand name, Spanish checked by a fluent speaker, speed on a real phone.
