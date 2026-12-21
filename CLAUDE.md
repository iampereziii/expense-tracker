# CLAUDE.md — Expense Tracker

## Purpose

An **offline-first PWA** that replaces the household's Google Forms expense habit with effortless, sub-5-second logging of **cash spending** that syncs across two devices into one shared log. Bank and e-wallet spending is out of scope: it's visible in their own apps (ADR-0005). The entire design serves one goal: **make logging so fast and low-friction that the routine sticks.** If updating an expense isn't faster than the old Google Form, the project has failed — treat input speed as the primary feature, not a polish item.

- **Client:** Personal (Perez–Domingo household — two users, equal access)
- **Primary users:** Two non-technical household members, mobile-first, one-handed, on the go
- **Core goal:** Log a cash expense in **≤5 seconds, one-handed, at 375px**, working fully offline, syncing to the shared log when online

> Architecture docs live in the **ais** repo: `c:/local-instance/ais/projects/expense-tracker/` (project-spec, scoping, discovery, ADR-0001 Firestore, ADR-0002 Anonymous Auth, ADR-0005 flat cash-expenses collection, feature-brief-cash-only-wallet-app).

---

## Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Frontend | Next.js 14 (App Router) | **Static export** (`output: 'export'`) — no server runtime |
| Data / Sync | Firestore (Firebase) | Offline persistence (multi-tab IndexedDB cache); client SDK only, **no API layer** |
| Auth | Firebase Anonymous Auth | Silent device `uid` so rules can require an authenticated session; Google sign-in deferred (ADR-0002) |
| Hosting | AWS Amplify (static) | Cross-vendor by choice: Amplify hosts; Firebase = data + auth only |
| Styling | Tailwind CSS | Mobile-first @375px |
| Language | TypeScript (strict, `noUncheckedIndexedAccess`) | No `any` |
| Unit / E2E | Vitest / Playwright | |

---

## Structure

```
src/
  app/
    page.tsx              # "/"  — Fast Expense Input (the core loop) + this month's cash spent
    categories/page.tsx   # category add / rename / archive
    more/page.tsx         # links to secondary pages (categories)
    report/page.tsx       # "Expenses" tab: month picker, that month's cash spent, category bars, itemized list
    layout.tsx            # AuthProvider + NavBar + SW registration + metadata
    globals.css
  components/
    input/                # CategoryChips
    report/               # CategoryBreakdown, ExpenseList, MonthPicker
    ui/                   # Button, AmountField (primitives)
    providers/            # AuthProvider (anon sign-in + seed), RegisterSW
    NavBar.tsx, SyncIndicator.tsx
  lib/
    firebase.ts           # app + Firestore (persistent cache) + auth; HOUSEHOLD_ID
    money.ts              # PHP format / parse / roundCentavos
    report.ts             # rows, totals, category share, day groups, startOfMonth / addMonths (pure)
    constants.ts          # seed categories (Food, Bills)
  services/               # ALL Firestore access — expenses (cashExpenses), categories, sync, write
  hooks/                  # useCashExpenses, useCategories, useAllCategories, useOnlineStatus, useQueryData
  types/                  # Household, Category, Expense, NewExpense
public/  manifest.json, sw.js, icons/        firestore.rules        .env.example
```

---

## Conventions

- **Git:** branches `feat|fix|chore/<short-desc>`; PRs target `main`; conventional commits.
- **TypeScript strict** — `npm run typecheck` (`tsc --noEmit`) must pass; no `any` (use `unknown` + guards).
- **Tailwind only** — mobile-first, no UI component libraries (no shadcn/MUI/Chakra).
- **Currency is PHP everywhere** — format via `lib/money.ts`, never hardcode.
- **Naming:** Components `PascalCase` · hooks `useCamelCase` · lib/services `camelCase`.
- **Testing:** Vitest (`npm test`) for logic; Playwright (`npm run test:e2e`) for the input loop and the offline-log-then-sync flow.

---

## How to Engage

1. **Input speed is the product.** Before adding anything, ask whether it helps or hurts the ≤5-second one-handed log. The amount field is pre-focused on `/`; logging is a number + a chip tap + Save.
2. **Offline persistence is the architecture — never weaken it.** Firestore is initialized once in `lib/firebase.ts` with a persistent multi-tab cache. All writes must succeed offline and reconcile on reconnect. No blocking network calls on the write path.
3. **All data access goes through `services/`.** Pages/components never import Firestore directly — use `services/expenses.ts` and `categories.ts`. The data model (and the `HOUSEHOLD_ID` scope) is enforced in one place.
4. **Everything is household-scoped.** All reads/writes live under `households/{householdId}`. This is what lets real auth drop in later — don't write data outside a household.
5. **Categories archive, never delete.** Expenses reference categories by id; hard-deleting orphans history. "Remove" sets `archived: true`; hard delete only when nothing references it.
6. **Cash expenses need no period.** They live in the flat `households/{id}/cashExpenses` collection (ADR-0005); logging is never gated. `date` is set from the device clock so the month query matches offline logs. The old `periods/`, `accounts/`, `savingsPots/` and `allocations/` data is left untouched and unread.
7. **Totals are derived, never stored.** The month total is computed at read time from the month's expenses, so it can't drift from the entries that produced them. Keep the math in `lib/report.ts` as pure functions — that's where it's testable.
8. **For "what's current best practice" questions** (PWA tooling, Firestore APIs) — use WebSearch; don't rely on training-time knowledge.

---

## What Doesn't Belong Here

- **A backend/API layer** — there isn't one by design; the client SDK + Security Rules are the backend. No Next.js API routes without revisiting ADR-0001.
- **Real auth / login UX** — deferred (ADR-0002). Anonymous Auth only for MVP.
- **Out-of-scope features** — budgets, accounts, savings, cash-in or cash-on-hand tracking (retired by ADR-0005; revisit triggers live there), chart libraries (the Expenses view uses plain CSS bars), CSV/PDF export, multi-currency, recurring transactions, multi-household. Post-MVP; must not creep into the build.
- **Credentials beyond the public Firebase config** — never commit `.env.local`.
