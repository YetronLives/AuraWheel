# Campaura

Campaura (formerly AuraWheel) is a residence-hall app. Residents join their school and hall, link to their RA, and get hall announcements, events, groups and chat, a campus map, their class schedule and campus resources. A lighter Wellbeing tab offers check-ins, calming activities and an AI assistant. RAs and housing staff get a resident monitor, duty logs, incident and maintenance reports, and recognition.

The first pilot is at Kennesaw State University (KSU), shipped through TestFlight. The app is multi-school: each school's data is kept separate by the database's row-level security.

## Stack

- Expo SDK 58 (React Native 0.88, React 19), TypeScript
- React Navigation, TanStack Query for server data, Zustand for UI state
- Supabase: Postgres with row-level security, Auth, Realtime, Edge Functions (Deno)
- Expo push notifications, Sentry crash reporting (optional), EAS Build and Update

## Requirements

- Node 24 LTS (Expo SDK 58 supports Node 22.13+, 24.3+ and 26+; Node 25 is not supported)
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and Docker, for the local database
- [EAS CLI](https://docs.expo.dev/eas/) 28.4 or newer (`npm i -g eas-cli`), for builds. Older versions can't read `app.config.ts`.

## Getting started

```bash
cd mobile
npm install
cp .env.example .env   # then fill in the Supabase URL and anon key
npm start              # scan the QR code with Expo Go
```

The app stops at launch with a clear message if the Supabase values are missing. Expo Go covers most of the app. Push notifications need a real build (see [Release](#release)).

## Local database

Migrations in `supabase/migrations/` are the source of truth for the schema. `supabase/seed.sql` adds KSU demo data for local and branch databases.

```bash
npm run db:start   # the full Supabase stack in Docker
npm run db:reset   # rebuild from migrations, then load the KSU seed
npm run test:db    # pgTAP security and alert tests
```

Studio runs at http://127.0.0.1:54323. Confirmation and password-reset emails land in the local mail viewer at http://127.0.0.1:54324.

To point the app at the local stack, set `EXPO_PUBLIC_SUPABASE_URL` to `http://<your Mac's LAN IP>:54321` and the anon key from `supabase status`. Seeded accounts, all with the password `campaura-demo`, live at University Village, floor 2:

| Account | Role |
| --- | --- |
| demo.student@students.kennesaw.edu | Student linked to the RA |
| demo.resident@students.kennesaw.edu | Student linked to the RA (has an open RA alert) |
| demo.ra@kennesaw.edu | RA for the floor |
| demo.admin@kennesaw.edu | Housing admin |

The seed never runs on `supabase db push`. Don't pass `--include-seed` to the pilot project.

## Hosted project setup

One-time setup for the pilot Supabase project:

```bash
supabase link --project-ref <project-ref>
npm run db:push                                   # apply migrations
supabase functions deploy                         # ai-chat, delete-account, send-push
supabase secrets set OPENAI_API_KEY=<key>         # used by ai-chat
supabase secrets set EXPO_ACCESS_TOKEN=<token>    # optional: only if Expo push security is on
npm run db:types                                  # regenerate src/types/database.ts after schema changes
```

Then, in the Supabase dashboard:

- **Push fan-out:** in the SQL editor run `select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');`. New announcements and events then notify the right residents from the database. Until it's set, the app triggers the send itself.
- **Auth > URL configuration:** add `campaura://**` to the redirect URLs. Add `exp://**` too while testing email links in Expo Go. Keep "Confirm email" on.

## Checks

```bash
npm run typecheck   # tsc
npm run lint        # ESLint (eslint-config-expo)
npm test            # Jest: sign-in, auth links, deep links, schedule, errors, components
npm run test:db     # pgTAP: tries to break the security rules, checks RA alerts
```

GitHub Actions (`.github/workflows/mobile.yml`) runs all of these on every push and pull request that touches `mobile/`. It also bundles the app for iOS to catch missing modules.

## Release

Build settings live in `app.config.ts`, which layers per-environment values over `app.json`, and in `eas.json`. Each build profile (`development`, `preview`, `production`) reads its own EAS environment and publishes updates to its own channel.

1. **EAS project.** The app is linked to [@yetron/campaura](https://expo.dev/accounts/yetron/projects/campaura) through `owner` and `extra.eas.projectId` in `app.json`. Sign in with `eas login` as a member of the `yetron` account.
2. **Environment variables.** `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set for `preview` and `production`. Add them to `development` before using that profile. Add others the same way, for example:
   ```bash
   eas env:create --environment development --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co --visibility plaintext
   eas env:create --environment development --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <anon key> --visibility sensitive
   eas env:create --environment preview --environment production --name GOOGLE_MAPS_ANDROID_API_KEY --value <key> --visibility secret
   ```
   Optional: `EXPO_PUBLIC_SENTRY_DSN`, plus `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` to upload source maps. Also optional: `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL` and `EXPO_PUBLIC_SUPPORT_EMAIL`. iOS uses Apple Maps, so it needs no Maps key.
3. **Build and send to TestFlight:**
   ```bash
   eas build --profile production --platform ios
   eas submit --platform ios      # prompts for the App Store Connect app the first time
   ```
   Then add pilot testers in App Store Connect under TestFlight.
4. **Ship JavaScript-only fixes** without a new build: `eas update --channel production --message "..."`. Builds only take updates made for the same app `version`. Bump `version` in `app.json` whenever native code or config changes.

`preview` makes an internal-distribution build for testing on registered devices. `development` makes a simulator build against the development environment. To use a development client instead, `npx expo install expo-dev-client` and set `"developmentClient": true` on that profile. Note this makes `npm start` open development builds rather than Expo Go.

App icons come from `scripts/generate-icons.py` (`python3 scripts/generate-icons.py`, needs Pillow).

## Deep links

| Link | Opens |
| --- | --- |
| `campaura://home`, `community`, `wellbeing`, `resources` | Main tabs |
| `campaura://events`, `groups`, `schedule`, `map`, `check-in`, `profile`, `privacy` | That screen |
| `campaura://auth/confirmed`, `campaura://auth/reset-password` | Email confirmation and password reset links from Supabase Auth |

## Project layout

```
mobile/
├── App.tsx                 # providers, navigation container, deep links
├── app.json, app.config.ts # Expo config (static, then per-environment)
├── eas.json                # build profiles
├── src/
│   ├── api/                # Supabase client and per-feature queries and mutations
│   ├── components/         # shared UI
│   ├── constants/          # theme, colors, app constants
│   ├── hooks/              # notifications and other shared hooks
│   ├── lib/                # monitoring and local notifications
│   ├── navigation/         # navigators, route types, deep-link config
│   ├── screens/            # auth, onboarding, main, social, activities, admin
│   ├── store/              # Zustand: UI preferences and session
│   └── types/              # generated database types and app types
├── supabase/
│   ├── migrations/         # schema, applied in order
│   ├── functions/          # ai-chat, delete-account, send-push
│   ├── tests/database/     # pgTAP tests
│   └── seed.sql            # KSU demo data (local only)
├── docs/                   # data retention and RA data-visibility policies
└── scripts/                # icon generator
```

## Policies

- [Data retention](docs/data-retention.md): what is kept, for how long, and what account deletion removes
- [RA data visibility](docs/ra-data-visibility.md): who can see check-ins, alerts and notes
- [Staff dashboard spec](../STAFF_DASHBOARD_SPEC.md): handoff for the planned web dashboard

## License

MIT
