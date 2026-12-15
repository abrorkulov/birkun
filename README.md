# BirKun — Bir kun, boshqa hayot

Mobile app (Expo / React Native) + API (Hono on Vercel, Postgres on Neon) for BirKun:
a closed club where you either **work a real day** in an ordinary profession and get paid (Ish kuni),
or **write a sealed letter** to a master of a rare craft and, if chosen, spend a day beside them (Premium).

```
apps/
  api/      Hono + Drizzle ORM + Neon Postgres, deployed to Vercel
  mobile/   Expo SDK 58, expo-router, TypeScript
design-ref/ Original HTML design prototype (source of truth for the UI)
```

## API (`apps/api`)

```bash
cd apps/api
cp .env.example .env        # fill DATABASE_URL, JWT_SECRET, ADMIN_KEY
npm install
npm run db:push             # create tables in Neon
npm run db:seed             # 5 premium + 4 job doors, promo codes
npm run dev                 # http://localhost:8787
```

Endpoints live under `/v1`: `auth/otp`, `auth/verify`, `me`, `doors`, `letters`, `cards`, `promos`,
`payments`, `bookings`, `tickets`, `orders`, `chat`, `disputes`, and `admin/*` (header `x-admin-key`).

- **SMS**: set `ESKIZ_EMAIL` / `ESKIZ_PASSWORD` (Eskiz.uz). Without them the API runs in test mode and
  `/v1/auth/otp` returns the code as `devCode` — do not ship to real users that way.
- **Payments**: `/v1/payments` uses a mock provider for now (marks paid immediately). Payme / Click / Uzum
  checkout is the next integration point (`apps/api/src/routes/commerce.ts`).
- **Secretariat**: verdicts on letters, chat replies, dispute statuses, door edits and promo codes go
  through `/v1/admin/*`.

## Mobile (`apps/mobile`)

```bash
cd apps/mobile
cp .env.example .env        # EXPO_PUBLIC_API_URL
npm install
npx expo start              # press i / a / w, or scan the QR with Expo Go
```

Screens map to the design in `apps/mobile/SCREENS.md`. UI strings are Uzbek with Russian and English
translations (`src/i18n`).
