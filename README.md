# Findora

Mobile-first neighbourhood lost and found reporting application built with React Native, Expo, and TypeScript.

## Tech Stack

- **Framework:** React Native + Expo SDK 58
- **Language:** TypeScript (`strict: true`)
- **Navigation:** React Navigation (Bottom Tabs + Native Stack)
- **Icons & Safe Area:** `@expo/vector-icons`, `react-native-safe-area-context`

## Project Structure

```text
├── App.tsx                  # Root entry rendering src/core/AppShell.tsx
├── index.ts                 # Expo root component registration
├── assets/                  # App icons and splash assets
└── src/
    ├── core/                # Root providers and application shell
    ├── components/          # Shared UI primitives (cards, badges, headers, empty states)
    ├── constants/           # App-wide configuration and report category definitions
    ├── features/            # Feature modules (reports state, types, mock neighbourhood data)
    ├── navigation/          # Tab and stack navigators with strict param types
    ├── screens/             # Screen components (Feed, Report, Activity, Profile, Detail)
    ├── theme/               # Design tokens (colors, spacing, radius, typography)
    └── utils/               # Pure helper utilities
```

## Architecture & Design Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Complete technical architecture (screens, navigation flow, data models, state management, API structure, authentication strategy, validation rules, and scalability plan).
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — Mobile-first, accessible design system (colors, typography, spacing, buttons, cards, form fields, icons, status badges, loading states, and empty states).

## Architecture & Design Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Complete technical architecture (screens, navigation flow, data models, state management, API structure, authentication strategy, validation rules, and scalability plan).
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — Mobile-first, accessible design system (colors, typography, spacing, buttons, cards, form fields, icons, status badges, loading states, and empty states).

## Getting Started

```bash
npm install
npm run start
```

Available scripts:

- `npm run start` — Start Expo Metro bundler
- `npm run android` — Launch on Android emulator/device
- `npm run ios` — Launch on iOS simulator (macOS)
- `npm run web` — Launch in web browser
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
