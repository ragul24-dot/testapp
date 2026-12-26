# Findora Production Build & Deployment Guide

This guide covers clean setup verification, environment configuration, pre-release checks, and production build commands for Android, iOS, and Web.

## 1. Prerequisites

- Node.js 20+ (LTS recommended) and npm
- Git
- Expo CLI (invoked via `npx expo`)
- For cloud native builds: EAS CLI (`npm install -g eas-cli`) and an Expo account
- Optional local simulators: Android Studio (Android emulator) or Xcode (macOS iOS simulator)

## 2. Clean Setup Verification

```bash
git clone https://github.com/ragul24-dot/testapp.git
cd testapp
npm ci
cp .env.example .env.local
```

Run the full pre-flight verification suite:

```bash
npm run typecheck
npm test
npx expo export --platform android --output-dir .expo-verify
rm -rf .expo-verify
```

On Windows PowerShell:

```powershell
Remove-Item -Recurse -Force .expo-verify
```

## 3. Environment Variables

Copy `.env.example` to `.env.local` for local development. `.env` and `.env.*` (except `.env.example`) are gitignored.

| Variable | Purpose | Required |
| --- | --- | --- |
| `EXPO_PUBLIC_APP_ENV` | `development`, `staging`, or `production` | No (defaults to `development`) |
| `EXPO_PUBLIC_API_BASE_URL` | Backend REST API origin when connecting a live server | No |
| `EXPO_PUBLIC_UPLOAD_ENDPOINT` | Signed media upload endpoint when connecting cloud storage | No |
| `EXPO_PUBLIC_ENABLE_ERROR_LOGGING` | Toggle external error sink forwarding (`true` / `false`) | No (defaults to `true`) |

> **Security Rule:** Never store private server secrets, signing certificates, or admin credentials in `EXPO_PUBLIC_*` variables. Client bundles are readable by end users.

## 4. Production App Metadata

Configured in `app.json`:

- **App Name:** `Findora`
- **Scheme:** `findora`
- **Version:** `1.0.0`
- **iOS Bundle Identifier:** `com.findora.app`
- **Android Package Name:** `com.findora.app`
- **Plugins:** `expo-secure-store`

## 5. Production Builds

### Option A: Expo Export (Static JS / Hermes Verification)

```bash
npx expo export --platform android --output-dir dist/android
npx expo export --platform ios --output-dir dist/ios
npx expo export --platform web --output-dir dist/web
```

### Option B: EAS Native Builds (App Store / Google Play)

1. Log in and initialize EAS configuration:
   ```bash
   eas login
   eas build:configure
   ```
2. Build production binaries:
   ```bash
   # Android App Bundle (.aab) for Google Play
   eas build --platform android --profile production

   # iOS Archive (.ipa) for App Store / TestFlight
   eas build --platform ios --profile production
   ```
3. Configure production environment secrets via EAS Secrets rather than committing `.env` files:
   ```bash
   eas env:create --name EXPO_PUBLIC_APP_ENV --value production --environment production
   ```

## 6. Pre-Release Checklist

- [ ] `npm run typecheck` exits with `0` errors.
- [ ] `npm test` passes all unit, component, integration, and E2E suites.
- [ ] `npx expo export --platform android` succeeds with no missing assets or bundler errors.
- [ ] No `.env`, API keys, `.jks`, `.p12`, or `.expo-verify/` files are tracked in Git.
- [ ] Verify `@findora.admin` RBAC guard blocks non-admin accounts from `AdminDashboard`.
- [ ] Verify approximate location fuzzing and exact-address stripping on new reports.
- [ ] Verify VoiceOver/TalkBack labels, focus order, and 200% text scaling on core screens.
- [ ] Attach a remote telemetry provider via `setErrorLogSink()` in `src/utils/logger.ts` when deploying with a backend.

## 7. Error Logging & Crash Recovery

- Unhandled React render errors are caught by `src/components/ErrorBoundary.tsx` (wrapped around `AppShell`) with an accessible retry screen.
- Navigation unhandled actions are logged through `NavigationContainer`'s `onUnhandledAction`.
- All logs flow through `src/utils/logger.ts`, which suppresses `debug`/`info` in production builds and automatically redacts emails, passwords, and session tokens.
