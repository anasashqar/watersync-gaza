# CLAUDE.md — WaterSync Project Rules & Context

> This file provides AI assistants with the rules, conventions, and technical context needed to work effectively on this codebase.

---

## Project Overview

**WaterSync** is a Spatial Intelligence Platform for managing water distribution in crisis zones (Gaza Strip). It uses GIS, AI algorithms, and offline-first data architecture to optimize water delivery logistics across relief organizations, stations, and drivers.

- **Language**: Arabic-first (RTL), bilingual UI
- **Architecture**: Fully client-side SPA — no backend server. All data lives in the browser (IndexedDB).
- **Offline-First**: The entire system works without internet. Data syncs when connectivity returns.

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Framework** | React | 19.2 |
| **Language** | TypeScript | ~5.9 |
| **Build Tool** | Vite | 7.3 |
| **Styling** | TailwindCSS | 4.2 |
| **Maps** | Leaflet + React-Leaflet | 1.9 / 5.0 |
| **Spatial Analysis** | Turf.js (@turf/turf) | 7.3 |
| **State Management** | Zustand | 5.0 |
| **Database** | IndexedDB (via `idb`) | 8.0 |
| **Charts** | Chart.js + react-chartjs-2 | 4.5 / 5.3 |
| **Icons** | Lucide React | 0.575 |
| **Routing** | React Router DOM | 7.13 |
| **Package Manager** | pnpm | — |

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
WaterSync_Latest_React/
├── index.html                  # Entry HTML with animated splash screen
├── vite.config.ts              # Vite config (React, TailwindCSS, offline tiles plugin)
├── tsconfig.app.json           # TypeScript config (strict mode, path aliases)
├── eslint.config.js            # ESLint flat config
├── package.json                # Dependencies & scripts (pnpm)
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
│       │   ├── MapSetup.tsx
│       │   ├── MapClickHandler.tsx
│       │   ├── StationsLayer.tsx
│       │   ├── PointsLayer.tsx
│       │   ├── RoutesLayer.tsx
│       │   ├── ExclusionZonesLayer.tsx
│       │   ├── GovernoratesLayer.tsx
│       │   ├── NeighborhoodsLayer.tsx
│       │   ├── StreetsLayer.tsx
│       │   ├── BufferZoneLayer.tsx
│       │   ├── SpatialAnalysisControls.tsx
│       │   ├── SimulationLayer.tsx
│       │   ├── MapIcons.ts
│       │   └── index.ts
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
- All data persists in **IndexedDB** (7 object stores: stations, points, trips, zones, executions, history, deliveries)
- No backend API calls — everything runs in the browser
- Cross-tab sync via **BroadcastChannel API**
- Auth state persisted via Zustand persist middleware in `localStorage`

### 2. Separation of Concerns
- **Engines** (`lib/engine/`) are pure algorithmic functions — no React, no side effects
- **Stores** (`stores/`) manage state with Zustand slices
- **Services** (`services/`) handle data loading, events, and notifications
- **Components** (`components/`) are grouped by feature domain

### 3. Role-Based Access
Three user roles with distinct capabilities:
- **Admin** (`admin`): Full access — manage stations/points, run AI analysis, dashboard, exclusion zones
- **NGO** (`ngo`): Contract management, point reservation, reports (scoped to own data)
- **Driver** (`driver`): Execute trips, log deliveries with GPS timestamps

### 4. Spatial-First Design
- Every entity has geographic coordinates
- Auto-classification: new points are auto-assigned to governorate/neighborhood via Point-in-Polygon
- Exclusion zones add 100km penalty weight to routing graph edges
- Buffer zone (Yellow Line) permanently excludes areas from distribution

---

## Key Algorithms

| Engine | File | What It Does |
|--------|------|-------------|
| **A\* Pathfinding** | `lib/engine/routing.ts` | Builds weighted graph from streets GeoJSON, finds shortest real-road paths, snap-to-street |
| **MDCVRP Solver** | `lib/engine/mdcvrp.ts` | Multi-Depot Capacitated Vehicle Routing: assigns trucks to points, bin-packing, nearest-neighbor + 2-opt optimization |
| **Spatial Analysis** | `lib/spatial/index.ts` | Point-in-Polygon, density analysis, coverage circles, AI station placement suggestions |

---

## Coding Conventions

### General
- **Language**: TypeScript with strict mode enabled (`noUnusedLocals`, `noUnusedParameters`)
- **Module system**: ESNext modules (`"type": "module"`)
- **Target**: ES2022
- **JSX**: `react-jsx` transform (no React import needed for JSX)

### Naming
- Components: `PascalCase.tsx` (e.g., `StationsLayer.tsx`)
- Stores: `use[Name]Store.ts` (e.g., `useAuthStore.ts`)
- Utility files: `camelCase.ts`
- Constants: `camelCase.ts` with `UPPER_SNAKE_CASE` exports

### State Management Pattern
```typescript
// Zustand store pattern used throughout:
import { create } from 'zustand'

const useExampleStore = create<ExampleState>((set, get) => ({
  data: [],
  addItem: (item) => set(state => ({ data: [...state.data, item] })),
}))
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
- UI text is predominantly in Arabic

---

## Map Configuration

- **Center**: Gaza Strip geographic center (defined in `lib/constants/geography.ts`)
- **Zoom**: 10–16 range
- **Base map**: Dual source — offline tiles (`/tiles/osm/{z}/{x}/{y}.webp`) or online OSM
- **Layers** (9 interactive layers): Base map, Buffer Zone, Governorates, Neighborhoods, Streets, Stations, Points, Routes, Exclusion Zones
- **Tile serving**: Custom Vite plugin serves tiles from sibling `../tiles/tiles/` directory

---

## IndexedDB Schema

| Store | Key Fields |
|-------|-----------|
| `stations` | id, name, lat, lng, capacity, contractedOrgs |
| `points` | id, name, lat, lng, type, beneficiaries, reservationStatus |
| `trips` | id, stationId, truckId, stops[], routeGeometry |
| `zones` | id, type (circle/rect/polygon/street), coordinates |
| `executions` | id, tripId, status, timestamps |
| `history` | id, pointId, deliveredAt, quantity |
| `deliveries` | id, tripId, pointId, orgId, driverId, stationId, quantity, status, loadCoords, unloadCoords, timestamp |

---

## Important Notes

1. **No backend**: This is a fully client-side application. Do not add API calls or server dependencies.
2. **GeoJSON data** in `public/data/` can be very large (streets.json ~5MB). Handle with care.
3. **Offline tiles** are served from a sibling directory (`../tiles/tiles/`), not included in this repo.
4. **Demo accounts** exist in `lib/demoAccounts.ts` for testing different roles.
5. **Splash screen** is rendered in `index.html` (not React) for instant display before JS loads.
6. **BroadcastChannel** syncs data across browser tabs — test with multiple tabs when working on data mutations.
