# BirKun: visual style v3, "Kun almashinuvi" (day swap)

Bone and linen grounds, mocha ink, one warm italic word per heading. Dark cards are Premium days, caramel
cards are job days, and the thin ring on a card is the part of the 24-hour day it takes.
Tokens live in `src/theme/v3.ts`; use them instead of raw values.

## Colour roles (`P`, `G`)
- `bone` screen, `linen` secondary surfaces and chips, `white` cards with a `hairline` bottom edge.
- `ink` text and primary buttons, `ink2` body, `meta` small text (4.5:1 on bone), `faint` disabled.
- `coffee` brand accent and italic words. `terra` only for new / unread. `danger` for destructive actions.
- `G.premium` (mocha) = you pay. `G.job` (caramel) = you get paid.

## Type (`TF`, `TT`)
- Bricolage Grotesque: headings and big words. Instrument Serif italic: one accent word per heading.
- Inter: body and buttons. JetBrains Mono: times, prices in rows, serial numbers.
- The display, accent and mono files in `assets/fonts` are merged builds with Cyrillic and the Uzbek letter ʻ
  (`scripts/build-fonts.py`). Do not swap them for the originals: Russian and Uzbek text would fall back.

## Layout
- Side padding 22. Radii in `RR`: cards 24 to 34, buttons and chips fully round. Tap targets at least 44.
- The main action sits in `BottomBar`. Screens must work from 360×640 up, in all three languages.
- A long single word goes in `FitText`, which shrinks it to its box instead of cutting it.

## Kit
- `src/components/v3/index.tsx`: Tap, Title, IconBtn, Header, Btn, BottomBar, Card, Tile, Chip, Segmented, Toggle,
  Field, Pill, DayRing, LifeCard, FitText, Section, Row, Steps, Skeleton, Empty, Status.
- `src/components/v3/overlays.tsx`: Toast (`useUI().say(text)`) and ConfirmSheet (`useUI().confirm({…})`).
- `src/components/v3/{auth,discover,premium,work,profile}`: pieces shared inside one area.

## Rules
- Every string goes through `t()` with the Uzbek text as the key; add ru and en in `src/i18n/dict`. A test checks this.
- Shared values: `.set()` / `.get()` in handlers and effects.
- Do not show numbers, promises or people that the API does not return.
