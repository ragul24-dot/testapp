# Findora

Mobile-first neighbourhood lost and found reporting application built with React Native, Expo SDK 58, and TypeScript.

## Features

- **Authentication & Onboarding:** Sign up, login, logout, encrypted session storage (`expo-secure-store`), password rules, and 3-step persistent onboarding.
- **Lost & Found Reporting:** Validated reporting forms with sensitive-data checks, draft autosave, review-before-submit screen, safe storage status, pickup instructions, and reward options.
- **Media & Privacy-First Location:** Camera/gallery image selection with upload fallback, map pin picker, current-location permission handling, approximate coordinate fuzzing, and exact address stripping.
- **Discovery, Search & Smart Matching:** Nearby report feed with pagination, global search, filter modal, recent searches, saved reports with status-change alerts, and conservative lost/found matching suggestions.
- **Safe Messaging & Notifications:** In-app report chat blocking phone/email leaks, unread badges, notification center with preferences, and permission handling.
- **Status Workflow, Trust & Safety & Admin Console:** 6-state status lifecycle (`open`, `potential_match`, `contacted`, `recovered`, `closed`, `expired`) with activity history, suspicious-content detection, user blocking, safe meetup guidance, moderation flags, audit log, and RBAC-protected admin dashboard (`@findora.admin`).
- **Accessibility & Resilience:** WCAG AA contrast tokens, dynamic font scaling (`maxFontSizeMultiplier`), screen-reader roles/labels, keyboard focus chaining, global `ErrorBoundary`, and PII-redacting structured logger.

## Tech Stack

- **Framework:** React Native 0.88 + Expo SDK 58
- **Language:** TypeScript (`strict: true`)
- **Navigation:** React Navigation (Bottom Tabs + Native Stack)
- **Storage & Native APIs:** `expo-secure-store`, `@react-native-async-storage/async-storage`, `expo-crypto`, `expo-image-picker`, `expo-location`, `expo-notifications`
- **Testing:** Jest (`jest-expo`) + React Native Testing Library (`@testing-library/react-native`)

## Project Structure

```text
├── App.tsx                  # Root entry rendering src/core/AppShell.tsx
├── index.ts                 # Expo root component registration
├── .env.example             # Public environment variable template
├── jest.setup.ts            # Global Jest setup and native module mocks
├── docs/
│   ├── ARCHITECTURE.md      # Technical architecture & data models
│   ├── DESIGN_SYSTEM.md     # Accessible design tokens & UI guidelines
│   └── DEPLOYMENT.md        # Clean setup, env config & production build guide
└── src/
    ├── __tests__/           # Unit, component, integration & E2E tests
    ├── components/          # Reusable accessible UI primitives & ErrorBoundary
    ├── constants/           # Categories & validated EXPO_PUBLIC_* env config
    ├── core/                # AppShell (providers, ErrorBoundary, NavigationContainer)
    ├── features/            # Auth, onboarding, reports, messaging, notifications, safety
    ├── navigation/          # Tab & stack navigators with typed params
    ├── screens/             # Application screens
    ├── theme/               # Colors, spacing, radius, shadows & typography
    └── utils/               # Formatters & PII-redacting production logger
```

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Complete technical architecture, navigation flow, data models, API structure, authentication strategy, and scalability plan.
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — Accessible design system (colors, typography, spacing, components, loading and empty states).
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Clean setup, environment verification, and production build instructions (Android, iOS, Web, and EAS).

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run start
```

Available scripts:

- `npm run start` — Start Expo Metro bundler
- `npm run android` — Launch on Android emulator/device
- `npm run ios` — Launch on iOS simulator (macOS)
- `npm run web` — Launch in web browser
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run Jest unit, component, integration, and E2E tests
- `npm run test:watch` — Run Jest in watch mode

## Quality & Security Notes

- Only `EXPO_PUBLIC_*` environment variables are exposed in the client bundle. Never place private API secrets, signing keys, or database credentials in `.env*` client variables.
- Exact street numbers, apartment units, and raw GPS coordinates are sanitized/fuzzed before public display.
- Error logs emitted via `src/utils/logger.ts` automatically redact emails, passwords, and session tokens.
