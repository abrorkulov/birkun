# BirKun — visual style v2

The club look stays: **warm black rooms, light from behind doors, paper and wax for anything written,
tickets for anything earned.** v2 makes it feel finished and alive: consistent headers, real artwork
instead of placeholders, tactile press feedback, proper loading/empty/error states, no dead buttons.

## Colour roles (src/theme)
- `C.bg #0f0b09` screens; cards use `Card` (top-lit `#1d1612 → #140f0c`, hairline `C.hair`).
- **Amber** (`C.amber`, `C.amberSoft`) = Premium / you pay / primary actions.
- **Green** (`C.green`, `C.greenSoft`) = Job day / you get paid.
- **Paper** (`C.paper`, `C.paperInk`, Fell/Courier type) = letters, forms, receipts, envelopes.
- **Wax red** (`C.wax`, `C.red`) = seals, unread badges, destructive.
- Text: `C.ink` titles, `C.muted` body, `C.dim` meta. Never pure white/grey.

## Type
- Titles: Cormorant (`F.serif`) 32/35 screen title, 24–28 section heroes, 17–20 card titles.
- Body: DM Sans 13–15, line-height ≈ 1.5. Kickers: DM Sans 700, 10px, letterSpacing 2, caps.
- Data/serials/dates: Courier (`F.mono`/`F.monoBold`). Big numbers: Big Shoulders (`F.block`).
- Letters & paper: IM Fell (`F.fell`, `F.fellItalic`).

## Layout
- Horizontal padding **22** (20 for headers). Vertical rhythm: 8 / 14 / 22 / 28.
- Sections: `<Section title="…" action="Barchasi" />` (caps kicker + hairline + optional link).
- Corner radii (`R`): cards 8, sheets 16, buttons 2. Paper, tickets and doors keep their own shapes.
- Bottom CTAs sit on a fade (`Linear` transparent → `C.bg`) so content never shows through.

## Kit (use these — don't hand-roll)
`src/components/kit.tsx`
- `Header` — every pushed screen: round back button, optional kicker/title/sub, right actions (`IconBtn`).
- `Press` — any tappable card/row (scale 0.97 + haptic). `IconBtn` — round glassy icon button with badge.
- `Card`, `Section`, `Pill`, `Segmented`, `Avatar`.
- `Skeleton` / `SkeletonList` — first load. `Status` (ui.tsx) — error with retry.
- `Empty` — empty states (closed door or icon, serif line, hint, action). Never leave a blank screen.
- `useUI().confirm({ title, body, ok, danger, onOk })` — confirmations (Alert.alert is a no-op on web).
`src/components/ui.tsx` — `Btn` (gold/green/cream/outline/ghost/dark/red), `Chip`, `Toggle`, `Radio`, `Row`, `PhotoSlot` (pass `door` → illustrated `DoorArt` poster), `Toast` via `useUI().say()`.
`src/lib/actions.ts` — `shareText`, `addToCalendar`, `openMaps`, `callPhone`. `src/lib/photo.ts` — `pickPhoto()` → JPEG data URL.
`src/lib/queries.ts` — includes `useSaved`, `useSavedIds`, `useSaveToggle(doorId)`, `useNotifications`.

## Motion
- Lists: `entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}` on rows (Reanimated).
- Screens slide from the right; sheets slide up. Keep durations 160–320 ms.

## Behaviour rules
- No "coming soon" toasts and no buttons that do nothing: implement it (see lib/actions) or remove it.
- Every data screen: skeleton on first load, pull-to-refresh, error with retry, a real empty state.
- Every user-visible string goes through `t('Uzbek source')` with ru + en in the screen group's dict file.
- Works at 375×812 and inside the web phone frame (`src/lib/frame.tsx`); use `useFrame()` not `useWindowDimensions()`.
