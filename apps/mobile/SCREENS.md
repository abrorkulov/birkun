# BirKun mobile — screen map

Source of truth for the look: `design-ref/screens.html` (inline-styled HTML of the prototype, 375×812 phone)
and its logic `design-ref/dc_script.js` (state, derived values, copy). Line numbers below point into `screens.html`.
Values in `{{ … }}` are computed in `dc_script.js → renderVals()`; read it for exact copy and formulas.

Translate CSS → React Native faithfully: same sizes, colours, fonts, letter-spacing (em × font-size = px),
gradients (`Linear`, `Radial`, `LightCone` in `src/components/Gradients.tsx`), `boxShadow` strings work as-is
(RN 0.88 new arch), `transform` + `transformOrigin` work. `font:700 11px 'DM Sans'` → `{fontFamily: F.sansBold, fontSize: 11}`.
Font map (`src/theme`): Cormorant Garamond → F.serif / serifItalic / serifMedium, DM Sans → F.sans / sansMedium / sansBold,
Courier Prime → F.mono / monoBold, Cinzel → F.roman / romanSemi, Big Shoulders Display 900 → F.block, IM Fell English → F.fell / fellItalic.

Real data replaces the prototype's hard-coded state: use hooks in `src/lib/queries.ts`, calls in `src/lib/api.ts`.
`useAct(fn, [keysToInvalidate])` wraps mutations with error toasts. Toast: `useUI().say(text)`.
All user-facing strings go through `useT()` (`src/i18n`): key = Uzbek text; add ru/en in the group's dict file.

## Routes

| Route (src/app) | Design | Data / actions |
|---|---|---|
| `index.tsx` Splash | L18 | after 2.2s → token ? `/home` : seenIntro ? `/reg` : `/lang` |
| `lang.tsx` | L25 | `usePrefs.setLang`; CTA → `/onb` |
| `onb.tsx` | L35 | 3 slides (copy in dc_script `onbs`); skip/finish → `setSeenIntro(true)`, `/reg` |
| `reg.tsx` | L46 | name + phone inputs (real), invite code optional → `api.auth.otp(phone)` → `/sms`. Show devCode in toast when returned |
| `sms.tsx` | L57 | 4-digit keypad → `api.auth.verify` → `setToken`; new user or !user.onboarded → `/form`, else `/home`. Resend timer |
| `(app)/form.tsx` | L65 | anketa: name+surname, profession (secret), city, dream → `api.me.update({..., onboarded:true})` → `/home` |
| `(app)/(tabs)/home.tsx` | L77 | `useDoors({type})` premium/job toggle, 5 doors, focus door, countdown to `door.deadline`, CTA → `/exp/[id]` or `/job/[id]`; envelope row if `unopened(letters)` → `/reply/[letterId]`; active ticket row → `/ticket` |
| `(app)/(tabs)/catalog.tsx` | L90 | chips Barchasi/Premium/Ish kuni/Osmon/Oshxona/Sahna (`useUI.cat`), 2-col grid; search → `/results`, filter → `/filters` |
| `(app)/results.tsx` | L100 | text input query; list sorted by `fsort`; filters by ftype/fcity |
| `(app)/filters.tsx` | L109 | paper sheet modal: type, date strip, city, sort; apply → back |
| `(app)/job/[id].tsx` | L122 | door detail (job). CTA YOZILISH → `api.bookings.book` → `/jticket/[ticketId]` |
| `(app)/jticket/[id].tsx` | L132 | job ticket (ticket id). Link to `/wage/[bookingId]` |
| `(app)/wage/[id].tsx` | L146 | wage receipt (booking id) `useBooking` |
| `(app)/exp/[id].tsx` | L160 | premium detail; CTA → `/dates/[id]` |
| `(app)/dates/[id].tsx` | L177 | choose of `door.dates` → `useUI.setDraftDate`; CTA → `/letter/[id]` |
| `(app)/letter/[id].tsx` | L187 | textarea (draft in `useUI.draftLetter`), seal → `api.letters.send` → `/sealed/[letterId]` |
| `(app)/sealed/[id].tsx` | L201 | letter id; tracking timeline from letter.status/createdAt |
| `(app)/(tabs)/mail.tsx` | L210 | tabs Kelgan (decided) / Yuborilgan (sent/reading) from `useLetters` |
| `(app)/reply/[id].tsx` | L224 | press-and-hold seal (hold progress ring) → `api.letters.open` → `/verdict/[id]` |
| `(app)/verdict/[id].tsx` | L237 | accepted/rejected look; CTA pay → `/pay/[id]` or ticket; rejected → catalog |
| `(app)/pay/[id].tsx` | L253 | letter id; `useQuote`, `useCards`, choose card → `api.payments.pay` → `/pticket/[ticketId]` |
| `(app)/pticket/[id].tsx` | L268 | premium ticket (ticket id) |
| `(app)/(tabs)/ticket.tsx` | — | Tab "Chipta": list of active tickets (`useTickets`) styled like history tickets; tap → pticket/jticket; empty state → catalog |
| `(app)/(tabs)/profile.tsx` | L281 | `useMe`, counts from letters/tickets/orders; rows to sub-screens |
| `(app)/pedit.tsx` | L294 | personal data edit → `api.me.update` |
| `(app)/chat.tsx` | L309 | `useChat` (polls), `api.chat.send`, quick replies; `api.chat.seen` on focus |
| `(app)/disputes.tsx` | L319 | `useDisputes`, steps explainer, CTA → `/dnew` |
| `(app)/dnew.tsx` | L330 | pick order (`useOrders`), reason, text → `api.disputes.create` → `/dview/[id]`. Accepts `?orderId=&kind=` params |
| `(app)/dview/[id].tsx` | L346 | dispute status + log, cancel |
| `(app)/history.tsx` | L356 | tabs CHIPTALAR (`useTickets`) / TOʻLOVLAR (`useOrders`); payment tap → `/dnew?orderId=…` |
| `(app)/cards.tsx` | L365 | `useCards`, main card (`me.mainCardId`), payout card, add-card sheet → `api.cards.add` |
| `(app)/settings.tsx` | L378 | notif/priv toggles → `api.me.update`, language → `usePrefs.setLang` + `api.me.update({lang})`, logout, delete account (confirm) |
| `(app)/faq.tsx` | L389 | accordion (copy in dc_script `FAQ`) |
| `(app)/promocode.tsx` | L397 | `api.promos.apply/remove`, own invite code from `me.ownCode` (registered on the API), copy + share |
| `(app)/notifications.tsx` | new | feed from `useNotifications()` (derived on the API: letters, verdicts, tickets, shifts, chat, disputes, new doors); grouped by day; marks seen |
| `(app)/saved.tsx` | new | `useSaved()` bookmarked doors; filter premium/job; remove via `useSaveToggle` |
| `(app)/master/[id].tsx` | new | master page for door `id`: signature, quote on paper, plan, stats, CTA to the door |
| `(app)/how.tsx` | new | "Qanday ishlaydi": both paths step by step, fees, refunds, safety, CTAs |
