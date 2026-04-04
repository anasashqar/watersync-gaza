# CLAUDE.md — WaterSync Project Rules & Context

> This file provides AI assistants with the rules, conventions, and technical context needed to work effectively on this codebase.

---

## Project Overview

**WaterSync** is a Spatial Intelligence Platform for managing water distribution in crisis zones (Gaza Strip). It uses GIS, AI algorithms, and offline-first data architecture to optimize water delivery logistics across relief organizations, stations, and drivers.

### Key Facts

- **Owner**: لجنة الطوارئ (Emergency Committee) — manages all stations, geographic data, and approves NGOs
- **Users**: ~50-70 relief organizations + ~200-300 drivers
- **Language**: Arabic-only (RTL) — no English UI required
- **Phase**: Transitioning from academic prototype to production system
- **Products**: Web Dashboard (React) + Android Driver App (APK) + Cloud Backend (Supabase)
- **Supabase Project ID**: `goaiuatvuqtaeukxscnt`

### Architecture

- **Current State**: pnpm Monorepo with Supabase cloud backend partially integrated
- **Target State**: Cloud-backed system with central PostgreSQL database (Supabase), Offline-First sync, and a native Android app for drivers
- **Offline Strategy**: Short outages (hours, not days). Offline Queue with "Server Wins" conflict resolution.

---

## Monorepo Structure (pnpm Workspaces)

```
WaterSync/
├── pnpm-workspace.yaml         # Defines workspace packages
├── package.json                # Root scripts & shared devDependencies
├── .env                        # Root env (Supabase keys)
├── CLAUDE.md                   # This file — AI context
├── README.md                   # Project overview & status
│
├── apps/
│   └── web/                    # React + Vite web application
│       ├── .env                # Vite env (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
│       ├── package.json        # App-specific dependencies
│       ├── vite.config.ts      # Vite config (React, TailwindCSS, offline tiles plugin)
│       ├── tsconfig.app.json   # TypeScript (strict, noUnusedLocals, noUnusedParameters)
│       ├── index.html          # Entry HTML with animated splash screen
│       └── src/
│           ├── main.tsx        # React entry point
│           ├── App.tsx         # Root component: map + sidebar + router + auth
│           ├── index.css       # Global styles + TailwindCSS
│           ├── lib/
│           │   ├── supabase.ts       # ⭐ Supabase client singleton
│           │   ├── supabase/         # Supabase utilities (e.g., typed client helpers)
│           │   ├── engine/           # Pure algorithmic engines
│           │   │   ├── routing.ts    # A* pathfinding + routing graph builder
│           │   │   └── mdcvrp.ts     # Multi-Depot Capacitated VRP solver
│           │   ├── spatial/          # Spatial utilities (Point-in-Polygon, geo-classification)
│           │   ├── database/         # IndexedDB schema + operations (legacy local cache)
│           │   ├── constants/        # Gaza bounds, colors, DB constants
│           │   └── syncMiddleware.ts # BroadcastChannel cross-tab sync
│           ├── services/             # ⭐ Supabase CRUD service layer (16 files)
│           │   ├── authService.ts          # Auth (login, signup, session, profile CRUD)
│           │   ├── stationService.ts       # Station CRUD (fully implemented)
│           │   ├── pointService.ts         # Point CRUD (fully implemented)
│           │   ├── organizationService.ts  # Organization CRUD (fully implemented)
│           │   ├── exclusionZoneService.ts # Exclusion zone CRUD (fully implemented)
│           │   ├── contractService.ts      # Contract CRUD (fully implemented)
│           │   ├── tripService.ts          # Trip CRUD + lifecycle (fully implemented)
│           │   ├── reservationService.ts   # Reservation CRUD + availability (fully implemented)
│           │   ├── driverService.ts        # Driver CRUD (fully implemented)
│           │   ├── deliveryService.ts      # Delivery CRUD (TODO stubs)
│           │   ├── weeklyPlanService.ts    # Weekly plan CRUD (TODO stubs)
│           │   ├── auditService.ts         # Audit logging (TODO stubs)
│           │   ├── syncService.ts          # Offline sync engine class (TODO stubs)
│           │   ├── DataLoaderService.ts    # GeoJSON data loading
│           │   ├── EventBus.ts             # Central event bus (pub/sub)
│           │   └── NotificationRulesEngine.ts  # Smart notification system
│           ├── stores/                     # ⭐ Zustand state management
│           │   ├── useAuthStore.ts         # Auth + role management (Supabase Auth)
│           │   ├── useDataStore.ts         # Composed store (core + reservation + sync slices)
│           │   ├── useDatabaseStore.ts     # IndexedDB init & CRUD (legacy)
│           │   ├── useDriverStore.ts       # Driver management (DB→Local mapping)
│           │   ├── useTripStore.ts         # Trip management (DB→Local mapping)
│           │   ├── useReservationStore.ts  # Reservation management (DB→Local mapping)
│           │   ├── useMapStore.ts          # Map layer visibility + base map source
│           │   ├── useUIStore.ts           # UI state (sidebar, theme, panels)
│           │   ├── useSimulationStore.ts   # Route simulation playback
│           │   └── data/                   # Store slices
│           │       ├── coreSlice.ts        # Stations, points, trips, zones CRUD
│           │       ├── reservationSlice.ts # Point reservation lifecycle
│           │       ├── syncSlice.ts        # Delivery records + sync engine
│           │       └── types.ts            # Slice type definitions
│           └── components/                 # UI components (by feature domain)
│               ├── map/                    # 14 map layer components
│               ├── sidebar/               # Sidebar panels
│               ├── toolbar/               # App header + toolbar
│               ├── editor/                # Layer editor (add/edit/delete + drag-drop)
│               ├── auth/                  # Login screen (Supabase Auth)
│               ├── onboarding/            # NGO contract manager
│               ├── driver/                # Driver interface
│               ├── reports/               # Dashboard + reports
│               └── ui/                    # Shared UI components
│
├── packages/
│   └── shared/                 # ⭐ Shared TypeScript package
│       ├── package.json
│       └── src/
│           ├── index.ts        # Barrel export
│           ├── types/          # Auto-generated Supabase DB types + domain types
│           │   ├── database.types.ts  # Auto-generated from Supabase (npx supabase gen types)
│           │   ├── auth.ts            # UserRole, AuthUser, Profile, etc.
│           │   └── index.ts           # Re-exports + type helpers (InsertRow, UpdateRow, etc.)
│           ├── validation/     # Zod schemas for runtime validation
│           ├── constants/      # Shared constants (geography, etc.)
│           └── utils/          # Shared utility functions
│
├── docs/                       # Project documentation
│   ├── FEATURES.md             # Product requirements by phase
│   ├── USERS.md                # User personas & journeys
│   ├── SPEC.md                 # Technical specification
│   └── Project_Value_Proposition.md  # Value proposition
│
└── supabase/                   # Supabase config & migrations
    └── migrations/             # SQL migration files
```

---

## Tech Stack

### Web Dashboard (apps/web)

| Layer                | Technology                 | Version   |
| -------------------- | -------------------------- | --------- |
| **Framework**        | React                      | 19.2      |
| **Language**         | TypeScript                 | ~5.9      |
| **Build Tool**       | Vite                       | 7.3       |
| **Styling**          | TailwindCSS                | 4.2       |
| **Maps**             | Leaflet + React-Leaflet    | 1.9 / 5.0 |
| **Spatial Analysis** | Turf.js (@turf/turf)       | 7.3       |
| **State Management** | Zustand                    | 5.0       |
| **Local Database**   | IndexedDB (via `idb`)      | 8.0       |
| **Charts**           | Chart.js + react-chartjs-2 | 4.5 / 5.3 |
| **Icons**            | Lucide React               | 0.575     |
| **Routing**          | React Router DOM           | 7.13      |
| **Package Manager**  | pnpm (workspaces)          | —         |

### Backend (Supabase Cloud — Partially Integrated)

| Layer        | Technology             | Status                            |
| ------------ | ---------------------- | --------------------------------- |
| **Database** | PostgreSQL (Supabase)  | ✅ 13 tables + RLS                |
| **Auth**     | Supabase Auth          | ✅ Working (login/signup/session) |
| **API**      | Supabase Client / REST | ✅ 9 services fully implemented   |
| **Realtime** | Supabase Realtime      | 🔲 Planned                        |

---

## Development Commands

```bash
# Install dependencies (from root)
pnpm install

# Start dev server (port 5173)
pnpm dev

# Type-check (from root)
npx tsc --project apps/web/tsconfig.app.json --noEmit

# Build for production
pnpm build

# Lint
pnpm lint
```

---

## Path Aliases

```typescript
// tsconfig.app.json + vite.config.ts
"@/*" → "apps/web/src/*"
"@watersync/shared" → "packages/shared/src/index.ts"
"@watersync/shared/*" → "packages/shared/src/*"

// Usage examples:
import { supabase } from '@/lib/supabase'
import type { Station, InsertRow } from '@watersync/shared'
```

---

## Service Layer Architecture (Hybrid Approach)

### Pattern: DB Types → Local Types

Services return **DB types (snake_case)** from `@watersync/shared`. Stores map them to **Local UI types (camelCase)**.

```
Supabase → Service (snake_case) → Store (maps to camelCase) → Component
```

### Type Helpers

```typescript
// From @watersync/shared
type InsertRow<T extends TableName> = TablesInsert<T>;  // For creating rows
type UpdateRow<T extends TableName> = TablesUpdate<T>;  // For updating rows

// Usage:
function createStation(data: InsertRow<'stations'>): Promise<Station> { ... }
function updateStation(data: UpdateRow<'stations'>): Promise<Station> { ... }
```

### Service Status

| Service           | File                      | Status               | Functions                                                          |
| ----------------- | ------------------------- | -------------------- | ------------------------------------------------------------------ |
| **Auth**          | `authService.ts`          | ✅ Fully implemented | login, signup, logout, getSession, getProfile, updateProfile, etc. |
| **Station**       | `stationService.ts`       | ✅ Fully implemented | CRUD + search                                                      |
| **Point**         | `pointService.ts`         | ✅ Fully implemented | CRUD + by-station queries                                          |
| **Organization**  | `organizationService.ts`  | ✅ Fully implemented | CRUD + approval flow                                               |
| **ExclusionZone** | `exclusionZoneService.ts` | ✅ Fully implemented | CRUD                                                               |
| **Contract**      | `contractService.ts`      | ✅ Fully implemented | CRUD + org/station queries                                         |
| **Trip**          | `tripService.ts`          | ✅ Fully implemented | CRUD + lifecycle (assign, start, complete, cancel)                 |
| **Reservation**   | `reservationService.ts`   | ✅ Fully implemented | CRUD + availability check + expiry                                 |
| **Driver**        | `driverService.ts`        | ✅ Fully implemented | CRUD + by-org queries                                              |
| **Delivery**      | `deliveryService.ts`      | 🔲 TODO stubs        | Signatures defined, no implementation                              |
| **WeeklyPlan**    | `weeklyPlanService.ts`    | 🔲 TODO stubs        | Signatures defined, no implementation                              |
| **Audit**         | `auditService.ts`         | 🔲 TODO stubs        | Signatures defined, no implementation                              |
| **Sync**          | `syncService.ts`          | 🔲 TODO stubs        | SyncEngine class defined, no implementation                        |

---

## Architecture Principles

### 1. Offline-First

- All data persists locally for offline operation
- **Current**: IndexedDB (7 object stores) as local cache + Supabase PostgreSQL as cloud source of truth
- Cross-tab sync via **BroadcastChannel API**
- Offline Queue: operations queue locally and sync when connection returns (TODO)
- Auth state persisted via Zustand persist middleware in `localStorage`

### 2. Separation of Concerns

- **Engines** (`lib/engine/`) are pure algorithmic functions — no React, no side effects
- **Services** (`services/`) handle Supabase CRUD — components/stores NEVER call Supabase directly
- **Stores** (`stores/`) manage state with Zustand — map DB types to local UI types
- **Components** (`components/`) are grouped by feature domain

### 3. Role-Based Access with Data Isolation

Three user roles:

- **Admin** (`admin`): Full access — manage stations/points, run AI analysis, dashboard, approve NGOs
- **NGO** (`ngo`): Contract management, point reservation, weekly planning, reports (scoped to own data)
- **Driver** (`driver`): Execute ONE pre-assigned trip, log deliveries with GPS+timestamp (< 2 seconds)

**Data Isolation:** PostgreSQL Row Level Security ensures each NGO only sees its own data. Drivers only see their assigned trip.

### 4. Spatial-First Design

- Every entity has geographic coordinates
- Auto-classification: new points are auto-assigned to governorate/neighborhood via Point-in-Polygon
- Exclusion zones add 100km penalty weight to routing graph edges
- Buffer zone (Yellow Line) permanently excludes areas from distribution

### 5. Driver Simplicity

- The driver app must be **extremely simple** — drivers are not tech-savvy
- One tap to confirm delivery (< 2 seconds)
- Read-only route (cannot modify assignments)
- Large buttons, clear steps, Arabic RTL
- Must work on mid-range to old Android phones (< 20MB APK)

---

## Coding Conventions

### General

- **Language**: TypeScript with strict mode enabled (`noUnusedLocals`, `noUnusedParameters`)
- **Module system**: ESNext modules (`"type": "module"`)
- **Target**: ES2022
- **JSX**: `react-jsx` transform (no React import needed for JSX)
- **UI Language**: Arabic only — all user-facing text in Arabic, RTL layout
- **Unused params in stubs**: Prefix with `_` (e.g., `_orgId`) for TODO functions

### Naming

- Components: `PascalCase.tsx` (e.g., `StationsLayer.tsx`)
- Stores: `use[Name]Store.ts` (e.g., `useAuthStore.ts`)
- Services: `[name]Service.ts` (e.g., `stationService.ts`)
- Utility files: `camelCase.ts`
- Constants: `camelCase.ts` with `UPPER_SNAKE_CASE` exports
- DB types: `snake_case` (as returned by Supabase)
- Local UI types: `camelCase` (mapped in stores)

### State Management Pattern (Hybrid Approach)

```typescript
// Store pattern: DB → Local mapping
import { create } from "zustand";
import type { Trip } from "@watersync/shared";
import * as tripService from "@/services/tripService";

interface LocalTrip {
  id: string;
  orgId: string; // camelCase ← db.org_id (snake_case)
  scheduledDate: string; // camelCase ← db.scheduled_date
  // ...
}

function mapTripToLocal(db: Trip): LocalTrip {
  /* ... */
}

const useTripStore = create<TripStore>((set, get) => ({
  trips: [],
  fetchTrips: async (orgId?: string) => {
    const dbTrips = await tripService.getTrips(orgId);
    set({ trips: dbTrips.map(mapTripToLocal) });
  },
}));
```

### Styling

- **TailwindCSS 4** is the primary styling method
- Global styles in `src/index.css`
- RTL: `<html lang="ar" dir="rtl">` set in `index.html`
- Fonts: IBM Plex Sans Arabic, Noto Sans Arabic, Inter

---

## Key Algorithms

| Engine               | File                    | What It Does                                                                    |
| -------------------- | ----------------------- | ------------------------------------------------------------------------------- |
| **A\* Pathfinding**  | `lib/engine/routing.ts` | Builds weighted graph from streets GeoJSON, finds shortest real-road paths      |
| **MDCVRP Solver**    | `lib/engine/mdcvrp.ts`  | Multi-Depot Capacitated Vehicle Routing: bin-packing + nearest-neighbor + 2-opt |
| **Spatial Analysis** | `lib/spatial/index.ts`  | Point-in-Polygon, density analysis, coverage circles, AI station suggestions    |

---

## Supabase Database Tables (13 tables)

| Table                   | Key Fields                                                       | RLS |
| ----------------------- | ---------------------------------------------------------------- | --- |
| `profiles`              | id, role, full_name, org_id, is_active                           | ✅  |
| `organizations`         | id, name, type, contact_name, status                             | ✅  |
| `stations`              | id, name, lat, lng, capacity, daily_capacity                     | ✅  |
| `points`                | id, name, lat, lng, type, capacity, beneficiaries                | ✅  |
| `trips`                 | id, org_id, driver_id, station_id, status, stops, route_geometry | ✅  |
| `deliveries`            | id, trip_id, point_id, org_id, quantity, status                  | ✅  |
| `reservations`          | id, point_id, org_id, status, expires_at                         | ✅  |
| `exclusion_zones`       | id, name, zone_type, coordinates                                 | ✅  |
| `institution_contracts` | id, org_id, station_id, trucks_count, status                     | ✅  |
| `weekly_plans`          | id, org_id, week_start, plan_data, status                        | ✅  |
| `drivers`               | id, full_name, phone, org_id, license_number                     | ✅  |
| `audit_log`             | id, user_id, action, entity, details                             | ✅  |
| `notifications`         | id, user_id, type, message, read                                 | ✅  |

---

## Known Issues & Current Work

### Resolved ✅

- TypeScript compilation passes cleanly (`npx tsc --noEmit → exit code 0`)
- All service↔store API contracts match correctly
- InsertRow/UpdateRow generics use table name strings (`'stations'`, not `Station`)
- authService UserRole casts + null coalescing applied

### Active Issues

1. **Arabic text mojibake** — Some component files restored from Git have garbled Arabic text (PowerShell BOM encoding issue). Affects `components/`, some `stores/`, and `lib/` files.
2. **White screen after login** — May be caused by encoding corruption or a component error (StationsPanel/SupplyDemandPanel).
3. **Map tiles 404** — Offline tiles (`tiles/osm/{z}/{x}/{y}.webp`) not found; need to be served from sibling directory.

### Next Steps (Priority Order)

1. Fix Arabic text encoding (re-extract files from Git with proper UTF-8)
2. Debug white screen after login
3. Implement TODO stub services (delivery, weeklyPlan, audit, sync)
4. Commit all current fixes

---

## Important Notes

1. **Monorepo**: The project uses pnpm workspaces. `packages/shared` is imported as `@watersync/shared` in `apps/web`.
2. **Services are the ONLY Supabase interface**: Components and stores must NEVER import `supabase` client directly. Always go through service functions.
3. **Auth flow**: `authService.ts` → `useAuthStore.ts` → `LoginScreen.tsx`. Session persistence via `supabase.auth.onAuthStateChange()`.
4. **GeoJSON data** in `apps/web/public/data/` is accurate and production-ready.
5. **Offline tiles** are served from a sibling directory (`../tiles/tiles/`), not included in this repo.
6. **InsertRow/UpdateRow convention**: Always use table name strings: `InsertRow<'stations'>`, never `InsertRow<Station>`.
7. **Branch**: `feature/expansion-v2` — ahead of `origin/feature/expansion-v2` by 1 commit.
8. **No financial tracking** — the system manages logistics and quantities only.

---

## AI Agent Git Commit Rules

- **Condition for Auto-Commit:** Commit ONLY when a logical unit of work is 100% complete OR explicitly requested.
- **Pre-Commit Verification:** Run `git status` and a brief `git diff` before committing.
- **Commit Message Format:** Use **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `style:`, `chore:`).
- **NEVER replace working implementations with stubs** — if a function has Supabase calls, it's implemented. Don't replace it.
- **NEVER rename exported functions** — stores depend on the exact function names exported by services.
