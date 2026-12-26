# Findora Design System

A modern, trustworthy, community-focused mobile design system built for neighbourhood lost-and-found reporting. Optimized for thumb reach, outdoor readability, and WCAG AA contrast.

---

## 1. Design Principles

- **Safe & Trustworthy:** Calm community teal (`#0F766E`) paired with clean white cards and warm off-white surfaces (`#F7F9F8`).
- **Accessible First:** All text/background combinations meet WCAG AA (`>= 4.5:1`), interactive controls meet `>= 44–48px` touch targets, and components expose `accessibilityRole`, `accessibilityLabel`, and `accessibilityState`.
- **Friendly & Clear:** Distinct status badges (`Lost`, `Found`, `Reunited`) combine colour, border contrast, and icons so status is never communicated by colour alone.

---

## 2. Design Tokens (`src/theme/`)

### Colors (`src/theme/colors.ts`)
- **Brand:** `primary` (`#0F766E`), `primaryPressed` (`#0D5E58`), `primaryLight` (`#CCFBF1`), `primaryTint` (`#F0FDFA`), `primaryDark` (`#115E59`)
- **Surfaces:** `background` (`#F7F9F8`), `surface` (`#FFFFFF`), `surfaceMuted` (`#F1F5F9`)
- **Text Hierarchy:** `textPrimary` (`#0F172A`), `textSecondary` (`#334155`), `textMuted` (`#64748B`), `textOnPrimary` (`#FFFFFF`)
- **Semantic Status:**
  - Lost: `lostText` (`#991B1B`) on `lostBg` (`#FEE2E2`) with `lostBorder` (`#FCA5A5`)
  - Found: `foundText` (`#065F46`) on `foundBg` (`#D1FAE5`) with `foundBorder` (`#6EE7B7`)
  - Reunited: `resolvedText` (`#334155`) on `resolvedBg` (`#E2E8F0`) with `resolvedBorder` (`#CBD5E1`)
- **Feedback:** `info*`, `warning*`, `error*`, and `skeletonBase` / `skeletonHighlight`

### Typography (`src/theme/typography.ts`)
| Token | Size / Line Height | Weight | Usage |
|---|---|---|---|
| `display` | 28 / 34 | 700 | Hero/feature headers |
| `screenTitle` | 24 / 30 | 700 | Screen headings |
| `sectionTitle` | 18 / 24 | 700 | Section & card group headers |
| `cardTitle` | 16 / 22 | 600 | Report card titles |
| `body` | 15 / 22 | 400 | Primary mobile body text |
| `bodyStrong` | 15 / 22 | 600 | Emphasized inline copy |
| `label` | 13 / 18 | 600 | Form labels, chips, tabs |
| `caption` | 12 / 16 | 500 | Metadata, timestamps, helper text |
| `button` | 15 / 20 | 600 | Button labels |

### Spacing, Radius, Touch Targets & Shadows (`src/theme/spacing.ts`)
- **Spacing:** `xxs: 2`, `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `xxl: 32`
- **Radius:** `sm: 8`, `md: 12`, `lg: 16`, `xl: 20`, `full: 999`
- **Touch Targets:** `touchTarget.min = 44`, `touchTarget.comfortable = 48`
- **Shadows:** `shadows.none`, `shadows.sm`, `shadows.md` (iOS shadow + Android elevation)

---

## 3. Component Catalog (`src/components/`)

Exported from `src/components/index.ts`:

- **`AppIcon`** — Standardized Ionicons wrapper (`xs: 14`, `sm: 16`, `md: 20`, `lg: 24`, `xl: 30`).
- **`Button`** — `primary`, `secondary`, `outline`, `danger`, `ghost` variants; `sm` / `md` / `lg` sizes (`>= 44–52px` height); `loading` spinner and `disabled` states.
- **`Card`** — `elevated`, `outlined`, and `subtle` surface variants with optional pressable interaction.
- **`ReportCard`** — Composes `Card`, `StatusBadge`, and `AppIcon` for scannable feed items.
- **`FormField`** — Accessible input with focus highlight, required indicator, leading icon, helper text, character counter, multiline support, and live-region error state.
- **`StatusBadge`** — Icon + uppercase pill badge for `Lost`, `Found`, and `Reunited`.
- **`FilterChips`** — Scrollable pill tabs with `accessibilityRole="tab"` and selected state.
- **`LoadingState` / `SkeletonCard` / `FeedSkeleton`** — Spinner state and animated pulse skeleton cards for mobile feed loading/refresh.
- **`EmptyState`** — Friendly empty/no-results state with circular icon badge and optional action `Button`.
- **`SafetyBanner`** — Community trust/info/warning callout for privacy and safe meetup guidance.
- **`ScreenContainer`** — `SafeAreaView` wrapper for consistent top/side insets.

---

## 4. In-App Preview

Open the **Neighbourhood** tab (`ProfileScreen`) and tap **View Design System** to inspect live swatches, typography, buttons, form fields, status badges, loading skeletons, and empty states on-device (`src/screens/DesignSystemScreen.tsx`).
