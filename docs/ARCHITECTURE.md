# Findora — Product & Technical Architecture

> Mobile-first neighbourhood lost and found reporting application built with **React Native**, **Expo (SDK 58)**, and **TypeScript**.

This document defines the complete technical architecture for Findora across screens, navigation, reusable UI components, data models, state management, API structure, authentication, validation, and future scalability. Sections distinguish between what is **implemented today** in `src/` and the **target production blueprint** for upcoming iterations.

---

## 1. Architecture Overview

Findora follows a **feature-oriented, layered mobile architecture**:

```text
App.tsx / index.ts
  └── src/core/AppShell.tsx          (SafeAreaProvider, ReportsProvider, NavigationContainer)
        └── src/navigation/          (RootNavigator -> MainTabNavigator + Modal/Detail Stack)
              └── src/screens/       (Screen composition & user interactions)
                    ├── src/components/        (Stateless, reusable UI primitives)
                    ├── src/features/reports/  (Domain types, context state, seed data)
                    ├── src/constants/         (Category metadata & config)
                    ├── src/theme/             (Colors, spacing, radius, typography)
                    └── src/utils/             (Pure formatters & helpers)
```

### Architectural Principles
- **Mobile-first ergonomics:** Thumb-friendly bottom tabs, `SafeAreaView` inset handling, `KeyboardAvoidingView` on forms, and concise scannable cards.
- **Strict TypeScript:** `tsconfig.json` enforces `"strict": true` across navigation params, domain models, and component props.
- **Domain isolation:** Feature logic (`src/features/reports/`) is decoupled from presentation (`src/components/`, `src/screens/`) so in-memory state can be swapped for persistent storage or REST/GraphQL APIs without rewriting screens.

---

## 2. Screen Inventory & Responsibilities

### Implemented Screens
| Screen | File | Role | Primary Interactions |
|---|---|---|---|
| **FeedScreen** | `src/screens/FeedScreen.tsx` | Primary neighbourhood feed | Search by keyword/street/neighbourhood, filter by `All Reports` / `Lost` / `Found` / `Reunited`, view active count, tap card to open `ReportDetail`. |
| **CreateReportScreen** | `src/screens/CreateReportScreen.tsx` | Guided lost/found report creation | Toggle `Lost` vs `Found`, select category chip, enter title, neighbourhood, location hint, description, reporter name, and contact note; submits into `ReportsContext` and navigates to `Feed`. |
| **ReportDetailScreen** | `src/screens/ReportDetailScreen.tsx` | Full report view & resolution action | Inspect category, neighbourhood/location, reporter, contact hint, and full description; toggle status between `open` (`Mark as Reunited`) and `resolved` (`Reopen Report`). |
| **ProfileScreen** | `src/screens/ProfileScreen.tsx` | Neighbourhood hub & summary metrics | Displays current neighbourhood zone and live counts for total reports, active lost items, and reunited items. |

### Planned Screens (Target Product Roadmap)
| Screen | Purpose | Entry Point |
|---|---|---|
| **Auth / Onboarding Stack** | Sign in / OTP or magic-link verification, neighbourhood zone selection | `RootNavigator` auth gate |
| **MapDiscoveryScreen** | Clustered lost/found pins within configurable radius (e.g. 500 m – 5 km) | `FeedScreen` toggle or dedicated tab |
| **ClaimThreadScreen** | Direct in-app messaging / verification questions between finder and owner | `ReportDetailScreen` ("Contact Neighbour") |
| **MyReportsScreen** | User's own posted reports, saved watches, and notification preferences | `ProfileScreen` |

---

## 3. Navigation Flow

Findora uses **React Navigation** (`@react-navigation/native-stack` + `@react-navigation/bottom-tabs`) with typed parameter lists in `src/navigation/types.ts`:

```typescript
export type MainTabParamList = {
  Feed: undefined;
  CreateReport: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  ReportDetail: { reportId: string };
};
```

### Flow Diagram

```mermaid
flowchart TD
  App["AppShell (SafeAreaProvider + ReportsProvider + NavigationContainer)"] --> Root["RootNavigator (Native Stack)"]
  Root --> Tabs["MainTabNavigator (Bottom Tabs)"]
  Tabs --> Feed["FeedScreen (Feed Tab)"]
  Tabs --> Create["CreateReportScreen (Report Tab)"]
  Tabs --> Profile["ProfileScreen (Neighbourhood Tab)"]
  Feed -->|"tap ReportCard (reportId)"| Detail["ReportDetailScreen"]
  Create -->|"submit valid report"| Feed
  Detail -->|"Mark as Reunited / Reopen"| Detail
```

### Planned Auth-Gated Navigation Extension
When authentication is introduced, `RootNavigator` branches conditionally on session state:
- **Unauthenticated:** `AuthStack` (`Welcome` -> `PhoneOrEmailAuth` -> `NeighbourhoodSelect`)
- **Authenticated:** `MainTabs` + detail/modal routes (`ReportDetail`, `ClaimThread`, `EditReport`)
- **Deep linking (`scheme: "findora"` in `app.json`):** `findora://reports/:reportId` maps directly to `ReportDetail`.

---

## 4. Reusable Components

All shared components live in `src/components/` and depend only on `src/theme/`, `src/constants/`, `src/utils/`, and domain types—never on navigation or side-effectful services.

| Component | File | Props Contract | Responsibility |
|---|---|---|---|
| **ScreenContainer** | `src/components/ScreenContainer.tsx` | `children`, `style?` | Applies top/horizontal `SafeAreaView` edges and app background token. |
| **StatusBadge** | `src/components/StatusBadge.tsx` | `type: ReportType`, `status: ReportStatus` | Renders colour-coded pill (`LOST`, `FOUND`, or `REUNITED`). |
| **FilterChips** | `src/components/FilterChips.tsx` | `selected: FeedFilter`, `onSelect` | Horizontal scrollable pill filter bar (`all`, `lost`, `found`, `resolved`). |
| **ReportCard** | `src/components/ReportCard.tsx` | `report: LostFoundReport`, `onPress` | Displays status badge, relative time, title, description preview, category icon, and neighbourhood/location hint. |
| **EmptyState** | `src/components/EmptyState.tsx` | `title`, `subtitle` | Consistent empty-result / missing-item placeholder with circular icon badge. |

### Planned Shared Primitives
- `FormField` / `ValidatedInput` — unified label, input, character counter, and inline error message.
- `PhotoPickerGrid` — multi-photo attachment preview with local compression before upload.
- `ConfirmationSheet` — accessible bottom-sheet confirmation for resolving, closing, or reporting spam.
- `OfflineBanner` — connectivity indicator when offline queue is active.

---

## 5. Data Models

### Implemented Core Types (`src/features/reports/types.ts`)

```typescript
export type ReportType = 'lost' | 'found';
export type ReportStatus = 'open' | 'resolved';
export type ReportCategory =
  | 'pets'
  | 'keys'
  | 'wallet'
  | 'electronics'
  | 'documents'
  | 'other';

export interface LostFoundReport {
  id: string;
  type: ReportType;
  status: ReportStatus;
  category: ReportCategory;
  title: string;
  description: string;
  neighbourhood: string;
  locationHint: string;
  reportedAt: string; // ISO-8601 UTC timestamp
  reporterName: string;
  contactHint: string;
}
```

### Target Production Domain Models (Backend + Persistence)

```typescript
export interface UserProfile {
  id: string;
  displayName: string;
  phoneOrEmailVerified: boolean;
  homeNeighbourhoodId: string;
  radiusMeters: number;
  createdAt: string;
}

export interface NeighbourhoodZone {
  id: string;
  name: string;
  city: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
}

export interface ReportRecord extends LostFoundReport {
  reporterId: string;
  neighbourhoodId: string;
  approxLat?: number;       // Rounded/jittered for privacy
  approxLng?: number;
  photoUrls: string[];
  claimCount: number;
  resolvedAt?: string;
  updatedAt: string;
}

export interface ClaimMessage {
  id: string;
  reportId: string;
  senderId: string;
  body: string;
  createdAt: string;
}
```

### Entity Relationships

```mermaid
erDiagram
  USER_PROFILE ||--o{ REPORT_RECORD : "creates"
  NEIGHBOURHOOD_ZONE ||--o{ USER_PROFILE : "home zone"
  NEIGHBOURHOOD_ZONE ||--o{ REPORT_RECORD : "scoped to"
  REPORT_RECORD ||--o{ CLAIM_MESSAGE : "has"
  USER_PROFILE ||--o{ CLAIM_MESSAGE : "sends"
```

---

## 6. State Management Strategy

Findora separates state into three clear layers so UI stays responsive and testable:

1. **Current Implementation — Feature Context (`ReportsContext`)**
   - `src/features/reports/ReportsContext.tsx` provides `reports`, `addReport`, `toggleResolveReport`, and `getReportById` via memoized `useReports()`.
   - Initialized with deterministic sample records from `src/features/reports/mockReports.ts`.
2. **Local UI State (`useState` / `useMemo`)**
   - Ephemeral screen state (search input, selected `FeedFilter`, form inputs in `CreateReportScreen`) stays local to the screen.
3. **Target Production State Architecture**
   - **Server / Remote Cache:** TanStack Query (`@tanstack/react-query`) for paginated feeds (`useInfiniteQuery`), optimistic status mutations (`toggleResolveReport`), background refetch on app focus, and offline cache persistence via AsyncStorage/MMKV.
   - **Client Session & Preferences:** Lightweight Zustand store or AuthContext for auth tokens (stored in `expo-secure-store`), active neighbourhood filter, and theme/notification preferences.

---

## 7. API Structure (Target Backend Contract)

Base URL: `https://api.findora.app/v1` (JSON over HTTPS, cursor-based pagination, Bearer JWT auth).

### Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/auth/otp/request` | Public | Send OTP / magic link to phone or email |
| `POST` | `/auth/otp/verify` | Public | Verify OTP and issue short-lived access + refresh tokens |
| `POST` | `/auth/refresh` | Refresh Token | Rotate expired access token |
| `GET` | `/neighbourhoods/nearby` | Bearer | Resolve neighbourhood zones by coordinates or query |
| `GET` | `/reports` | Bearer / Guest | List reports (`?neighbourhoodId=&type=&status=&category=&q=&cursor=&limit=20`) |
| `GET` | `/reports/:id` | Bearer / Guest | Fetch full report details |
| `POST` | `/reports` | Bearer | Create a new lost or found report |
| `PATCH` | `/reports/:id` | Bearer (Owner) | Edit details or update `status` (`open` / `resolved`) |
| `DELETE` | `/reports/:id` | Bearer (Owner) | Soft-delete or archive report |
| `POST` | `/reports/:id/media` | Bearer (Owner) | Request pre-signed object-storage upload URL for item photos |
| `GET` | `/reports/:id/claims` | Bearer (Participant) | List verification/contact thread messages |
| `POST` | `/reports/:id/claims` | Bearer | Initiate or reply to a claim thread |
| `POST` | `/reports/:id/flag` | Bearer | Report spam, abuse, or sensitive personal data |

### Standard Response Envelope

```json
{
  "data": {},
  "meta": {
    "nextCursor": "rep_01J...",
    "totalActive": 24
  }
}
```

### Standard Error Envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Title must be between 5 and 80 characters.",
    "fields": {
      "title": "Title is too short"
    }
  }
}
```

---

## 8. Authentication & Privacy Strategy

Neighbourhood lost-and-found apps require low friction to browse, strong accountability to post/message, and privacy protection for home addresses and personal IDs.

- **Browsing vs. Posting:**
  - Read-only neighbourhood feed browsing can work immediately after selecting a neighbourhood (guest mode).
  - Posting reports, claiming items, or viewing contact channels requires an authenticated account.
- **Passwordless Verification:**
  - Phone SMS OTP or Email Magic Link / OTP (via Supabase Auth, Firebase Auth, or custom OTP service) reduces drop-off on mobile devices and discourages spam accounts.
- **Secure Token Storage:**
  - Access tokens (short-lived, ~15 min) held in memory; refresh tokens (rotating, ~30 days) stored exclusively in **`expo-secure-store`** (never `AsyncStorage`).
- **Neighbourhood Privacy Safeguards:**
  - Location coordinates are fuzzed/rounded to ~150–300 m intersections on public feeds (`locationHint`), never exact home street numbers.
  - Reporter contact happens through masked in-app claim threads rather than exposing raw phone numbers publicly.
  - ID/Document category posts warn users not to upload visible government ID numbers or barcodes.

---

## 9. Validation Rules

Validation is enforced both **client-side** (immediate mobile feedback before submission) and **server-side** (authoritative schema check, e.g. Zod).

| Field | Required | Rules | Current Implementation (`CreateReportScreen`) |
|---|---|---|---|
| `type` | Yes | Must be `'lost'` or `'found'` | Enforced by `ReportType` union & segmented toggle |
| `category` | Yes | Must be one of `REPORT_CATEGORIES` (`pets`, `keys`, `wallet`, `electronics`, `documents`, `other`) | Enforced by `ReportCategory` union & chip grid |
| `title` | Yes | Trimmed non-empty; target **5–80 chars**; strip excessive whitespace | Trimmed non-empty check |
| `neighbourhood` | Yes | Trimmed non-empty; target **2–60 chars** or selected from verified zone list | Trimmed non-empty check |
| `locationHint` | No | Target max **100 chars**; defaults to `"Exact spot shared on contact"` | Defaults cleanly if blank |
| `description` | Yes | Trimmed non-empty; target **15–600 chars**; warn against posting sensitive PII (card/ID numbers) | Trimmed non-empty check |
| `reporterName` | No | Target **2–40 chars**; defaults to `"Neighbour"` | Defaults cleanly if blank |
| `contactHint` | No | Target max **120 chars**; defaults to `"Message via Findora"` | Defaults cleanly if blank |
| `photos` (Planned) | No | Max **3 images**, JPEG/PNG/WebP, max **5 MB** each after client compression | Planned |

---

## 10. Future Scalability Considerations

- **Geospatial Indexing:**
  - Use PostgreSQL + **PostGIS** (`GEOGRAPHY(Point, 4326)` with `GIST` index) or geohash prefixes so radius queries (`ST_DWithin`) scale smoothly across thousands of neighbourhoods without full-table scans.
- **Media Pipeline:**
  - Upload photos directly from the Expo client to object storage (S3 / Cloudflare R2) via short-lived pre-signed URLs, stripping EXIF GPS metadata server-side and generating thumbnails asynchronously.
- **Real-Time Alerts & Push Notifications:**
  - Integrate `expo-notifications` with neighbourhood + category subscriptions (e.g., instant push alert when a `pets` or `keys` report is posted within 2 km).
- **Offline-First & Resilience:**
  - Queue draft reports locally (`AsyncStorage` + retry queue) so neighbours in poor cellular coverage areas (parks, basements, transit stops) do not lose reports.
- **Moderation & Safety:**
  - Rate-limit report creation per user, add automated keyword/PII warnings for `documents`/`wallet` categories, and support community flagging with auto-hide thresholds.
- **Modular Codebase Growth:**
  - As features expand beyond reports (`features/auth/`, `features/claims/`, `features/notifications/`), keep domain services, API clients (`src/services/api/`), and feature hooks co-located under `src/features/<domain>/` so teams can iterate independently.
