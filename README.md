# BirKun — Bir kun, boshqa hayot

**One day, another life.** A closed club in Tashkent where you either **work a real day** in an ordinary
profession and get paid for it (*Ish kuni*), or **write a sealed letter** to a master of a rare craft and, if they
choose you, spend a day beside them (*Premium*).

```
apps/
  mobile/   Expo SDK 58 · React Native 0.88 · expo-router · TypeScript · Reanimated 4 · React Query · zustand
  api/      Hono on Vercel · Drizzle ORM · Neon Postgres · zod
design-ref/ the original HTML design prototype (reference only)
```

## What's in the app

| Area | Screens |
|---|---|
| First run | Splash with the opening door, language (uz / ru / en), onboarding, registration, SMS code, member form |
| Today | Five-door hero for Premium / Job days with countdown, your journey (letters in progress), new doors, notifications |
| Discover | Catalog with illustrated door posters, categories, search with synonyms & recent searches, filters, saved doors |
| Premium | Experience page → choose a date → write a letter on lined paper → wax seal → verdict envelope (press & hold to open) → payment with cards & promo codes → ticket (calendar, directions, share) |
| Job day | Shift page → book a seat → ticket (calendar, directions, share, cancel) → wage receipt (wage + master bonus − 5% fee) |
| You | Profile with photo, tickets & history, payment cards, promo & invite codes, chat with the secretariat (with photos), disputes & refunds (with receipt photos), notifications, settings, FAQ, how it works, master pages |

The whole UI follows one style guide — [`apps/mobile/STYLE.md`](apps/mobile/STYLE.md) — and a shared kit
(`src/components/kit.tsx`). On a desktop browser the web build renders inside a phone frame.


## Run it

```bash
# API
cd apps/api
cp .env.example .env        # DATABASE_URL (Neon), JWT_SECRET, ADMIN_KEY, optional ESKIZ_* for SMS, TELEGRAM_BOT_TOKEN
npm install
npm run db:push             # create/upgrade tables
npm run db:seed             # 5 premium + 4 job doors, promo codes
npm run dev                 # http://localhost:8787

# Mobile
cd apps/mobile
cp .env.example .env        # EXPO_PUBLIC_API_URL=https://birkun-api.vercel.app (or your local API)
npm install
npx expo start              # scan the QR with Expo Go, or press w for the web build
```

## Tests

```bash
cd apps/api    && npm test          # unit + route tests (no DB needed)
cd apps/api    && npm run test:e2e  # full user journey against the deployed API (needs ADMIN_KEY in .env;
                                    # the test account and all its rows are removed afterwards)
cd apps/mobile && npm test          # jest-expo: formatting, i18n completeness, API client, stores, UI kit
cd apps/mobile && npx tsc --noEmit  # typecheck
```

## Deploy

The API deploys to Vercel from `apps/api` (`vercel deploy --prod --cwd apps/api`). The database is Neon Postgres
(Vercel integration); schema changes are applied with `npm run db:push`.

## Before real users

- **SMS:** set `ESKIZ_EMAIL` / `ESKIZ_PASSWORD` (Eskiz.uz) in production. Local `npm run dev` exposes `devCode`
  only when no SMS provider is configured; production returns 503 until SMS is configured.
- **Telegram sign-in:** create a bot with @BotFather, put its token in `TELEGRAM_BOT_TOKEN` (Vercel, Production) and
  redeploy. The API registers the webhook itself and the app starts showing the Telegram button; without the token
  the button is hidden. The member shares their own number in the bot and gets a one-time code. It works without SMS.
- **Payments:** local development can use the mock provider. Production returns 503 until Payme / Click / Uzum
  checkout is integrated (`apps/api/src/routes/commerce.ts`). Card numbers are never stored — only brand + last 4.
- **Photos** (avatars, chat, dispute receipts) are stored as compressed data URLs in Postgres; move them to object
  storage (e.g. Vercel Blob) before scale.
