# BirKun: visual style v3, "Kun almashinuvi" (day swap)

Every profession is one drawn round object: a horizon for the captain, a plate for the chef, a wheel for the potter.
The disc is the hero of cards, tickets, letters and pages, on a flat ground of its own colour. Flat colour only: no
gradients, glows or decorative rings. "Kun" means both day and sun, so the sun is the brand's own disc.
Tokens live in `src/theme/v3.ts`, the drawings and their grounds in `src/components/v3/disc/art.ts`.

## Colour roles (`P`, `G`)
- `bone` screen, `linen` secondary surfaces and chips, `white` cards with a `hairline` bottom edge.
- `ink` text and primary buttons, `ink2` body, `meta` small text (4.5:1 on bone), `faint` disabled.
- `coffee` brand accent. `terra` only for new / unread. `danger` for destructive actions.
- `GROUND[kind]` (`bg`, `ink`, `soft`) = the ground of a disc and the text on it. Never put other colours on it.
- `G.premium` (mocha) = you pay. `G.job` (caramel) = you get paid.

## Grounds (`components/v3/Backdrop.tsx`)
No page stands on an empty sheet. `<Backdrop kind="…" />` is the first child of the screen and draws behind everything:
- `city` days, tickets, search, sign-in; `road` letters and codes; `suzani` you, masters, how it works; `tiles` settings, forms,
  disputes; `ikat` money and choosing a date; `things` the chat.
- Two tones only, one step darker than `bone`, so `ink`, `ink2`, `meta` and `coffee` text stays above 4.5:1 on them. Anything
  outlined (buttons, dashed boxes) needs a `bone` or `white` fill there.
- One slow movement per ground, on the UI thread, only while the screen is in front. The bottom 92 pt stay plain.
- Empty states get a picture of that very emptiness: `<Empty scene="…" />` (`disc/Vignette.tsx`). Without one, the sun rises.

## Type (`TF`, `TT`)
- Source Serif 4: headings, big words, letters. One colour per heading, no italics.
- Inter: body, buttons, labels, times and numbers in rows (`tabular-nums`).
- Both fonts have Cyrillic and the Uzbek letter ʻ. Import one weight at a time (`src/theme/fonts.ts`): the package root
  bundles every weight.

## Layout
- Side padding 22. Radii in `RR`: cards 24 to 34, buttons and chips fully round. Tap targets at least 44.
- The main action sits in `BottomBar`. Screens must work from 360×640 up, in all three languages.
- A long single word goes in `FitText`, which shrinks it to its box instead of cutting it.

## Kit
- `src/components/v3/index.tsx`: Tap, Title, IconBtn, Header, Btn, BottomBar, Card, Chip, Segmented, Toggle,
  Pill, DayRing, FitText, Section, Row, Steps, Skeleton, Empty, Status.
- `src/components/v3/disc`: `Disc` (the drawing), `Thumb`, `Poster`, `Strip`, `DoorHero`, and the motion below.
- `src/components/v3/overlays.tsx`: Toast (`useUI().say(text)`) and ConfirmSheet (`useUI().confirm({…})`).
- `src/components/v3/{auth,discover,premium,work,profile}`: pieces shared inside one area.

## Motion
Motion tells what happened; nothing moves only to decorate. All of it is still when the phone asks for reduced motion
or "Living pictures" is off in settings: use `useStill()` (`src/lib/motion.ts`), never `useReducedMotion`. Vibration goes
through `src/lib/haptics.ts`.
- `Disc live="loop"`: the drawing lives (the horizon banks, the turbine spins). Only one or two per screen: the front card, the hero.
  `live="full"` also plays its entrance; tapping a page's hero replays it.
- `useOpenDoor` + `FlightLayer`: the tapped card grows into the page and its disc rolls to the hero place. `heroSpot` holds
  that place for both, so change it there.
- `RollIn`: a disc rolls in from the side. `SunScene`: a rising sun, with `low` for errors. Tab bar: the sun rolls to the current tab.
- `disc/scenes.tsx`: `PrintOut` (ticket printer), `SealScene` (letter into the envelope), `useCountUp` (money), `Rosette` (bank cards).
- The sun tells time: `home/Sky` (hour of the day), `work/DayPlan` ("Live it" walks the plan, the card takes the colour of the hour),
  `profile/YearSun` (365 rays). `work/Packing`: the bag fills up. `premium/Desk`: an envelope on its road to the master.

## Rules
- Every string goes through `t()` with the Uzbek text as the key; add ru and en in `src/i18n/dict`. A test checks this.
- Shared values: `.set()` / `.get()` in handlers and effects.
- Do not show numbers, promises or people that the API does not return.
