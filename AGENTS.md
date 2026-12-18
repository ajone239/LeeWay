LeeWay is an npm workspaces monorepo (`leeway-workspace`). The Expo/React Native app is one workspace inside it, not the whole project.

## Project layout

```
.                       # workspace root: package.json (workspaces), prettier, supabase CLI
├── apps/
│   └── mobile/         # Expo app — package name `leeway-app`
│       ├── app.json, eas.json, tsconfig.json
│       └── src/
│           ├── app/        # Expo Router routes
│           ├── constants/
│           ├── hooks/
│           ├── providers/
│           └── store/
├── packages/
│   └── common/         # shared TS package — `@leeway/common` (src/index.ts, src/database.types.ts)
└── supabase/           # local Supabase project
    ├── config.toml
    ├── schemas/        # declarative schema (source of truth)
    ├── migrations/
    ├── tests/          # pgTAP tests
    └── seed.sql
```

- Workspaces: `apps/*`, `packages/*`. Install from the root; `node_modules` is hoisted to the root.
- `apps/mobile` depends on `@leeway/common`.
- `packages/common/src/database.types.ts` is generated — regenerate with `npm run sb:types`, do not hand-edit.
- Paths in the sections below are relative to `apps/mobile/` unless stated otherwise.

## Root commands

Run from the repo root:

```bash
npm run app        # start the Expo dev server (leeway-app)
npm run check      # typecheck leeway-app and @leeway/common
npm run format     # prettier --write
npm run lint       # prettier --check
npm run sb:start   # start local Supabase (also sb:stop, sb:status)
npm run db:reset   # reset local db
npm run db:test    # run supabase/tests
npm run db:sync    # sync declarative schemas → migrations
npm run sb:types   # regenerate packages/common/src/database.types.ts
```

Run `npm run check` and `npm run lint` before declaring any task done.

## Mobile app (`apps/mobile`)

Prioritize mobile-first patterns, performance, and cross-platform compatibility.

### Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `apps/mobile/package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

### Commands

Run from `apps/mobile/`:

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

### Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `apps/mobile/src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

### Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI from `apps/mobile/` as `npx eas-cli@latest <command>`; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

### Rules

- `apps/mobile/ios/` and `apps/mobile/android/` are generated (Continuous Native Generation) and gitignored. Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
