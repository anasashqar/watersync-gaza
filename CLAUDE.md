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

### Architecture

- **Current State**: Fully client-side SPA — all data in IndexedDB (browser)
- **Target State**: Cloud-backed system with central PostgreSQL database (Supabase), Offline-First sync, and a native Android app for drivers
- **Offline Strategy**: Short outages (hours, not days). Offline Queue with "Server Wins" conflict resolution.

---

## Tech Stack

### Web Dashboard (Current — React SPA)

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
| **Package Manager**  | pnpm                       | —         |

### Backend (Planned — Supabase Cloud)

| Layer        | Technology             | Purpose                                            |
| ------------ | ---------------------- | -------------------------------------------------- |
| **Database** | PostgreSQL (Supabase)  | Central data store with Row Level Security         |
| **Auth**     | Supabase Auth          | Username/password authentication + role management |
| **API**      | Supabase Client / REST | CRUD operations with auto-generated APIs           |
| **Realtime** | Supabase Realtime      | Live sync between clients                          |
| **Hosting**  | Vercel (free tier)     | Static web app hosting                             |

### Driver Mobile App (Planned — Android APK)

| Layer              | Technology              | Purpose                     |
| ------------------ | ----------------------- | --------------------------- |
| **Framework**      | React Native or Flutter | Lightweight Android app     |
| **Local Storage**  | SQLite / Room           | Offline data persistence    |
| **Backend Client** | Supabase Client         | Sync with cloud when online |

---

## Development Commands

```bash
# Install dependencies
pnpm install

# Start dev server (port 5173, auto-opens browser)
pnpm dev

# Type-check + build for production
pnpm build

# Lint
pnpm lint

# Preview production build
pnpm preview
```

---

## Project Structure

```
WaterSync/
├── index.html                  # Entry HTML with animated splash screen
├── vite.config.ts              # Vite config (React, TailwindCSS, offline tiles plugin)
├── tsconfig.app.json           # TypeScript config (strict mode, path aliases)
├── eslint.config.js            # ESLint flat config
├── package.json                # Dependencies & scripts (pnpm)
├── FEATURES.md                 # Product Requirements — all features by phase
├── USERS.md                    # User personas, permissions, and journeys
├── Project_Value_Proposition.md # Value proposition document
├── public/
│   ├── logo.png                # App logo
│   └── data/                   # GeoJSON geographic data
│       ├── governorates.json   # Gaza governorate boundaries
│       ├── neighborhoods.json  # Neighborhood polygons
│       ├── streets.json        # Street network for routing graph
│       └── buffer_zone.json    # Exclusion buffer zone (Yellow Line)
├── src/
│   ├── main.tsx                # React entry point + splash dismissal
│   ├── App.tsx                 # Root component: map + sidebar + router + auth
│   ├── index.css               # Global styles + TailwindCSS
│   ├── types/
│   │   └── index.ts            # All TypeScript interfaces (Station, Point, Trip, etc.)
│   ├── stores/                 # Zustand state management
│   │   ├── useAuthStore.ts     # Authentication + role management (persisted)
│   │   ├── useDataStore.ts     # Composed store (core + reservation + sync slices)
│   │   ├── useDatabaseStore.ts # IndexedDB initialization & CRUD
│   │   ├── useMapStore.ts      # Map layer visibility + base map source
│   │   ├── useUIStore.ts       # UI state (sidebar, theme, panels)
│   │   ├── useSimulationStore.ts # Route simulation playback
│   │   └── data/               # Store slices
│   │       ├── coreSlice.ts        # Stations, points, trips, zones CRUD
│   │       ├── reservationSlice.ts # Point reservation lifecycle
│   │       ├── syncSlice.ts        # Delivery records + sync engine
│   │       └── types.ts            # Slice type definitions
│   ├── lib/
│   │   ├── engine/             # Pure algorithmic engines (no UI dependencies)
│   │   │   ├── routing.ts      # A* pathfinding + routing graph builder
│   │   │   └── mdcvrp.ts       # Multi-Depot Capacitated VRP solver
│   │   ├── spatial/
│   │   │   └── index.ts        # Spatial utilities (Point-in-Polygon, geo-classification)
│   │   ├── database/
│   │   │   └── index.ts        # IndexedDB schema + operations (7 object stores)
│   │   ├── constants/
│   │   │   ├── geography.ts    # Gaza bounds, center coordinates
│   │   │   ├── colors.ts       # Color palettes for map layers
│   │   │   └── database.ts     # DB name + version constants
│   │   ├── utils/
│   │   │   └── index.ts        # General utility functions
│   │   ├── demoAccounts.ts     # Demo NGO/driver account configurations
│   │   └── syncMiddleware.ts   # BroadcastChannel cross-tab sync
│   ├── services/
│   │   ├── DataLoaderService.ts        # GeoJSON data loading
│   │   ├── EventBus.ts                 # Central event bus (pub/sub)
│   │   └── NotificationRulesEngine.ts  # Smart notification system
│   └── components/
│       ├── map/                # 14 map layer components
│       ├── sidebar/            # Sidebar panels (supply, demand, trips, zones)
│       ├── toolbar/            # App header + toolbar
│       ├── editor/             # Layer editor (add/edit stations & points)
│       ├── auth/               # Login screen + role selection
│       ├── onboarding/         # NGO contract manager (step-by-step wizard)
│       ├── driver/             # Driver interface (trips, delivery logging)
│       ├── reports/            # Dashboard + reports views
│       └── ui/                 # Shared UI components (toast, simulation panel)
└── dist/                       # Production build output
```

---

## Path Aliases

```typescript
// tsconfig.app.json + vite.config.ts
"@/*" → "src/*"

// Usage example:
import { useDataStore } from '@/stores/useDataStore'
import { GAZA_BOUNDS } from '@/lib/constants/geography'
```

---

## Architecture Principles

### 1. Offline-First

- All data persists locally for offline operation
- **Current**: IndexedDB (7 object stores: stations, points, trips, zones, executions, history, deliveries)
- **Target**: IndexedDB as local cache + Supabase PostgreSQL as central source of truth
- Cross-tab sync via **BroadcastChannel API**
- Offline Queue: operations queue locally and sync when connection returns
- Auth state persisted via Zustand persist middleware in `localStorage`

### 2. Separation of Concerns

- **Engines** (`lib/engine/`) are pure algorithmic functions — no React, no side effects
- **Stores** (`stores/`) manage state with Zustand slices
- **Services** (`services/`) handle data loading, events, and notifications
- **Components** (`components/`) are grouped by feature domain

### 3. Role-Based Access with Data Isolation

Three user roles with distinct capabilities:

- **Admin** (`admin`): Full access — manage stations/points, run AI analysis, dashboard, approve NGOs
- **NGO** (`ngo`): Contract management, point reservation, weekly planning, reports (scoped to own data)
- **Driver** (`driver`): Execute ONE pre-assigned trip, log deliveries with GPS+timestamp (< 2 seconds)

**Data Isolation (Target State):** PostgreSQL Row Level Security ensures each NGO only sees its own data. Drivers only see their assigned trip.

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

## Key Algorithms

| Engine               | File                    | What It Does                                                                                                          |
| -------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **A\* Pathfinding**  | `lib/engine/routing.ts` | Builds weighted graph from streets GeoJSON, finds shortest real-road paths, snap-to-street                            |
| **MDCVRP Solver**    | `lib/engine/mdcvrp.ts`  | Multi-Depot Capacitated Vehicle Routing: assigns trucks to points, bin-packing, nearest-neighbor + 2-opt optimization |
| **Spatial Analysis** | `lib/spatial/index.ts`  | Point-in-Polygon, density analysis, coverage circles, AI station placement suggestions                                |

---

## Coding Conventions

### General

- **Language**: TypeScript with strict mode enabled (`noUnusedLocals`, `noUnusedParameters`)
- **Module system**: ESNext modules (`"type": "module"`)
- **Target**: ES2022
- **JSX**: `react-jsx` transform (no React import needed for JSX)
- **UI Language**: Arabic only — all user-facing text in Arabic, RTL layout

### Naming

- Components: `PascalCase.tsx` (e.g., `StationsLayer.tsx`)
- Stores: `use[Name]Store.ts` (e.g., `useAuthStore.ts`)
- Utility files: `camelCase.ts`
- Constants: `camelCase.ts` with `UPPER_SNAKE_CASE` exports

### State Management Pattern

```typescript
// Zustand store pattern used throughout:
import { create } from "zustand";

const useExampleStore = create<ExampleState>((set, get) => ({
  data: [],
  addItem: (item) => set((state) => ({ data: [...state.data, item] })),
}));
```

### Component Organization

- Each feature domain has its own directory under `components/`
- Barrel exports via `index.ts` files
- Map layers are individual components composed in `App.tsx`

### Styling

- **TailwindCSS 4** is the primary styling method
- Global styles in `src/index.css`
- Inline styles used sparingly for dynamic layout (flex containers in `App.tsx`)
- Splash screen styles are inlined in `index.html` for instant render

### RTL Support

- `<html lang="ar" dir="rtl">` set in `index.html`
- Fonts: IBM Plex Sans Arabic, Noto Sans Arabic, Inter
- UI text is exclusively in Arabic

---

## Map Configuration

- **Center**: Gaza Strip geographic center (defined in `lib/constants/geography.ts`)
- **Zoom**: 10–16 range
- **Base map**: Dual source — offline tiles (`/tiles/osm/{z}/{x}/{y}.webp`) or online OSM
- **Layers** (9 interactive layers): Base map, Buffer Zone, Governorates, Neighborhoods, Streets, Stations, Points, Routes, Exclusion Zones
- **Tile serving**: Custom Vite plugin serves tiles from sibling `../tiles/tiles/` directory

---

## IndexedDB Schema (Current — Local Cache)

| Store        | Key Fields                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| `stations`   | id, name, lat, lng, capacity, contractedOrgs                                                           |
| `points`     | id, name, lat, lng, type, beneficiaries, reservationStatus                                             |
| `trips`      | id, stationId, truckId, stops[], routeGeometry                                                         |
| `zones`      | id, type (circle/rect/polygon/street), coordinates                                                     |
| `executions` | id, tripId, status, timestamps                                                                         |
| `history`    | id, pointId, deliveredAt, quantity                                                                     |
| `deliveries` | id, tripId, pointId, orgId, driverId, stationId, quantity, status, loadCoords, unloadCoords, timestamp |

---

## PostgreSQL Schema (Target — Central Database on Supabase)

> To be designed during Phase 1 implementation. Will mirror IndexedDB stores with additions:

| Table           | New Fields (beyond IndexedDB)                                  |
| --------------- | -------------------------------------------------------------- |
| `organizations` | name, contact, status (pending/approved/rejected), approved_at |
| `users`         | role (admin/ngo/driver), org_id, phone                         |
| `points`        | **beneficiary_count** (families/persons)                       |
| `weekly_plans`  | org_id, week_start, days[], status                             |
| `audit_log`     | user_id, action, entity, entity_id, timestamp, details         |
| `notifications` | user_id, type, message, read, created_at                       |

---

## Performance Requirements

| Requirement                    | Target                |
| ------------------------------ | --------------------- |
| Page load time                 | < 2 seconds           |
| Delivery confirmation (driver) | < 2 seconds (one tap) |
| Concurrent users               | ~200-300              |
| Daily sync operations          | ~400-600              |
| Daily delivery records         | ~800-1600             |
| Driver APK size                | < 20MB                |

---

## Notification System

| Channel      | Usage                                                                            |
| ------------ | -------------------------------------------------------------------------------- |
| **In-App**   | All regular notifications (new trips, completed deliveries, reservations)        |
| **WhatsApp** | Critical only (NGO approval/rejection, severe deficit alerts, field emergencies) |

---

## Important Notes

1. **Transitioning to backend**: The project is moving from fully client-side to cloud-backed. During transition, both IndexedDB and Supabase will coexist.
2. **GeoJSON data** in `public/data/` is accurate and production-ready. Updated by a technical person at the Emergency Committee.
3. **Offline tiles** are served from a sibling directory (`../tiles/tiles/`), not included in this repo.
4. **Demo accounts** exist in `lib/demoAccounts.ts` for testing different roles.
5. **Splash screen** is rendered in `index.html` (not React) for instant display before JS loads.
6. **BroadcastChannel** syncs data across browser tabs — test with multiple tabs when working on data mutations.
7. **No financial tracking** — the system manages logistics and quantities only.
8. **Contracts** are between NGOs and stations, containing only: number of trucks + contract duration.
9. **Default delivery quantity**: 15 cups per distribution point.

---

## PRD Documents Reference

| Document                       | Purpose                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| [`FEATURES.md`](./FEATURES.md) | Complete feature list organized by implementation phases                            |
| [`USERS.md`](./USERS.md)       | User personas, permissions, and detailed user journeys                              |
| [`SPEC.md`](./SPEC.md)         | Final technical specification — architecture, DB schema, auth, sync, and deployment |
| [`README.md`](./README.md)     | Project overview, status, and setup instructions                                    |

---

## AI Agent Git Commit Rules (Auto-Commit)

When acting as an AI assistant executing terminal commands, follow these strict rules for performing `git commit` actions automatically:

- **Condition for Auto-Commit:** Commit ONLY when a logical unit of work (feature, bug fix) is 100% complete OR explicitly requested by the user. Do not commit broken code mid-refactor.
- **Pre-Commit Verification:** Run `git status` and a brief `git diff` before committing to ensure no unintended files are staged.
- **Commit Message Format:** Use **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `style:`, `chore:`). Ensure messages accurately reflect the work performed.
- Detailed rules and boundaries are defined in the `.cursorrules` file.
