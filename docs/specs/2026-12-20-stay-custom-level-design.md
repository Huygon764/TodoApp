# Stay: custom level and times in the week

Date: 2026-12-20  
Status: Implemented

Mockup: [`assets/2026-12-20-stay-custom-level/index.html`](assets/2026-12-20-stay-custom-level/index.html)
(open it in a browser; the bottom bar switches between desktop and mobile width
and between before and after Start).

Changes [Stay and Pomodoro](2026-11-24-stay-pomodoro-design.md) and
`docs/product/stay-pomodoro.md`. Everything not named here stays as it is.

## Problem

The owner: "currently the feature, daily stay is only have 6,8,12h. But I think
it should be flexible? So we could custom it? And currently below show green,
but not show how time of that day". On phones: "when hover it will show, how
about phone?"

The level can only be 6, 8 or 12 hours. The week chart shows how full each day's
bar is, but not how long you stayed that day, or what that day's level was.

## Level

- The 6h, 8h and 12h buttons stay. A fourth button, **Custom**, sits after
  them. When the level is not one of the three, that button shows the level
  (e.g. "7h30") and is the selected one, the way Pomodoro shows "40 / 8".
- Custom opens a stepper under the buttons: −, the value, +, Set. A step is
  30 minutes; the range is **1h to 16h**. Set applies the value; tapping Custom
  again closes the stepper without changing anything.
- The rules stay as they are: before Start the level changes freely; after
  Start it can only go down (+ stops at the current level, and presets above it
  are disabled); going down to or below the time already stayed ends the day as
  done; after done the level is locked.
- The hint under the buttons stays for 6h, 8h and 12h and is empty for any
  other level.
- **A new day starts at the level of the most recent earlier day** that has a
  stay record, or at 8h when there is none. Today a new day always starts at 8h.

### How a level is written

Whole hours as "8h", half hours as "7h30". This applies wherever the level is
shown: the ring before Start ("of 7h30"), the ring when done ("7h30 stayed"),
the header chip ("7h30 done"), the toast ("Stay done. 7h30, 2 escapes.") and the
week detail line.

## Week chart

- Under each bar, above the weekday: the time stayed that day, short form
  ("6h12", or "45m" under an hour). It is in the `done` color when the day
  reached its level, otherwise muted. Days not started, and days after today,
  show nothing there.
- Under the chart, one **detail line** for the selected day:
  "Tue · 6h12 of 8h · 3 escapes · closed", "Wed · 8h of 8h · 1 escape ·
  reached", "Thu · not started". The escapes part is left out when there are
  none.
- The selected day is today when the modal opens. Tapping a column selects it
  (phone and desktop); on desktop, hovering a column selects it too. The
  selected column gets a light outline and a brighter weekday label. Nothing
  pops up and nothing needs a long press, so the phone and the desktop work the
  same way.
- The chart grows from 84px to about 104px tall to fit the time row.

## Data

- `StayDay.level`: a number of hours, from 1 to 16, a multiple of 0.5. The
  `enum: [6, 8, 12]` goes, in the model, in `levelChanges.from/to`, and in the
  request validators; existing records stay valid.
- The request to change the level takes the same number; a value outside the
  range or not a multiple of 0.5 is refused (400).
- The record for a new day is created with the level of the most recent earlier
  `StayDay` of that user (default 8).
- `StayLevel` in the frontend and backend types becomes `number`;
  `STAY_LEVELS` stays as the list of presets.
- Export and import carry the level as before. `validateImportPayload` checks
  that each stay day's level is in range and a multiple of 0.5, as it checks
  the pomodoro settings, so a bad file is refused before the user's data is
  wiped.

## Language

English and Vietnamese strings for Custom, Set, "not started", "reached",
"closed" and the detail line, in `locales/en.json` and `vi.json`.

## Glossary

`GLOSSARY.md`, **Level**: "The hours Stay asks of a day: 6, 8, 12, or a custom
value from 1 to 16 hours in half-hour steps."

## Out of scope

- A different level for each weekday, or a weekly plan.
- History beyond this week.
- Minute-level steps or levels above 16h.

## Proof

- Backend tests: a level of 7.5 is accepted and counts down 7h30; 0.5, 16.5 and
  7.25 are refused; after Start a level above the current one is refused and
  one at or below the time stayed ends the day as done; a new day takes the
  level of the most recent earlier day, and 8h when there is none; export and
  import round-trip a 7.5 level.
- Frontend: checked in the browser at desktop and mobile widths against the
  mockup: Custom and the stepper before and after Start, "7h30" in the ring,
  chip and toast, the time under each bar, and tapping a column on mobile
  width changes the detail line.
