# BirKun — Bir kun, boshqa hayot

**One day, another life.** A closed club in Tashkent where you either **work a real day** in an ordinary
profession and get paid for it (*Ish kuni*), or **write a sealed letter** to a master of a rare craft and, if they
choose you, spend a day beside them (*Premium*).

```
apps/
  mobile/   Expo SDK 58 · React Native 0.88 · expo-router · TypeScript · Reanimated 4 · React Query · zustand
  api/      Hono on Vercel · Drizzle ORM · Neon Postgres · zod
design-ref/ the first HTML prototype (history only; the app now follows design v3)
```

## What's in the app

| Area | Screens |
|---|---|
| First run | Splash, language (uz / ru / en), onboarding with interests, phone number, code by SMS or Telegram bot, member form, welcome |
| Today | A deck of life cards for Premium and job days |
| Discover | Door wall, categories, search, filters, map of Tashkent, calendar, day stories, masters, saved doors |
| Premium | Door → date → letter → tracking → reply card → payment with cards and promo codes → ticket |
| Job day | Door → booking → ticket → live shift with a checklist → pay sheet (wage + master bonus − 5% fee) → poster of the day |
| You | Profile, achievements, history, cards, invite codes, chat with the secretariat, disputes and refunds, settings, FAQ |

Every route is listed in [`apps/mobile/SCREENS.md`](apps/mobile/SCREENS.md); the design (v3, "Kun almashinuvi") is in
[`apps/mobile/STYLE.md`](apps/mobile/STYLE.md). On a desktop browser the web build renders inside a phone frame.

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

**Android app** (Expo Application Services): run in `apps/mobile`. `preview` gives an APK to install by link,
`production` an AAB for Google Play with the version code raised automatically.

```bash
npx eas-cli@latest build -p android --profile preview
```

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
