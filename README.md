# PERLA — Travel Planning Journal & Pearl Maps

> *The last travel planning app you'll ever need.*

**PERLA** is a full-stack AI travel-planning journal built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Leaflet (`react-leaflet`)**, **Zod**, and **Google Gemini (`@google/genai`)**. It organizes trips into visual folders, extracts saved spots ("Pearls") from pasted links or notes, anchors recommendations around your hotel, weaves full-day drag-and-drop itineraries, and exports directly to Google Maps, `.kml`, Notion Markdown, and printable PDF journals.

---

## 1. Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js `14.2.25` (App Router) + React `18.3` | Routing, SSR/static export, and serverless API routes |
| **Language & Validation** | TypeScript `5.7` + Zod `3.24` | Strict domain types (`src/types/perla.ts`) and AI JSON schema validation |
| **Styling** | Tailwind CSS `3.4` + Google Fonts | Dot-grid paper aesthetic, colorway tokens, and custom typography |
| **Interactive Mapping** | Leaflet `1.9` + `react-leaflet` `4.2` | Dynamic client-only map, numbered Pearl pins, polylines, and Hotel markers |
| **AI & Geocoding** | `@google/genai` (Gemini 2.5 Flash) + OpenStreetMap Nominatim | Place extraction, URL unwrapping, itinerary clustering, events, and Perla Assistant |
| **Persistence & Sharing** | `localStorage` repository + Base64URL share links + optional Supabase | Instant offline-first persistence with cloud sync schema ready |
| **Hosting** | GitHub Pages (static export) or Vercel (full-stack API) | Dual-mode build controlled by `GITHUB_PAGES=true` |

---

## 2. High-Level Architecture & Data Flow

PERLA uses a **resilient dual-mode architecture**. Every client action calls a typed wrapper in `src/lib/apiClient.ts`, which tries the Next.js backend (`/api/*` or `NEXT_PUBLIC_API_BASE_URL`) first and gracefully falls back to a deterministic local engine + live browser Nominatim geocoder when deployed as a static site (such as GitHub Pages).

```mermaid
flowchart TB
    subgraph UI["Frontend UI (Next.js App Router)"]
        Hub["/  (TravelFolderHub)"]
        WS["/travel?id=...  (PerlaWorkspace)"]
        Imp["/import  (Shared Trip Importer)"]
        Tabs["PearlsTab · ItineraryTab · HiddenPearlsTab"]
        Map["MapCanvas → LeafletMap (SSR-disabled)"]
        Agent["HoveringTravelAgent (Perla Assistant)"]
        Modals["ProjectFormModal · ExportTripModal · WorkspaceSyncModal"]
        WS --> Tabs
        WS --> Map
        WS --> Agent
        WS --> Modals
    end

    subgraph State["State & Persistence Layer"]
        Hook["useTravelProjects() Hook"]
        Repo["storage.ts (travelRepository / localStorage)"]
        Seeds["seedProjects.ts + seedPearls.ts"]
        Editor["itineraryEditor.ts (drag/reorder/recalculate)"]
        Export["exportTrip.ts (Maps URL · KML · Notion MD · PDF)"]
        Share["workspaceShare.ts (Base64URL · JSON · Supabase check)"]
        Hook <--> Repo
        Repo --> Seeds
    end

    subgraph ClientAPI["Client API Bridge"]
        ApiClient["src/lib/apiClient.ts"]
    end

    subgraph Backend["Next.js API Routes (Full-Stack Mode)"]
        R1["POST /api/extract"]
        R2["POST /api/itinerary"]
        R3["POST /api/recommend"]
        R4["POST /api/events"]
        R5["POST /api/agent"]
        Gemini["lib/gemini.ts + lib/schemas.ts (Zod)"]
        Resolver["lib/urlResolver.ts (Redirect Unwrapper + Nominatim)"]
        R1 & R2 & R3 & R4 & R5 --> Gemini
        R1 & R5 --> Resolver
    end

    subgraph StaticFallback["Browser Fallback Engine (GitHub Pages Mode)"]
        Fallbacks["src/lib/fallbacks.ts"]
        BrowserGeo["urlResolver.ts (URL Parser + CORS Nominatim)"]
    end

    UI <--> Hook
    UI --> Editor & Export & Share
    UI --> ApiClient
    ApiClient -->|"JSON API available"| Backend
    ApiClient -->|"Static host / offline"| StaticFallback
    Backend -->|"No GEMINI_API_KEY"| Fallbacks
```

---

## 3. Repository Structure

```text
PERLA/
├── .github/workflows/
│   └── deploy-pages.yml         # CI workflow: builds static export & deploys to GitHub Pages
├── supabase/
│   └── schema.sql               # Optional PostgreSQL schema (travel_projects + RLS) for cloud sync
├── next.config.mjs              # Switches between standard Next.js server & GitHub Pages static export
├── tailwind.config.ts           # Design tokens (lilac/plum/paper palette + font-logo/font-pearl/font-sans)
├── DEPLOY.md                    # Step-by-step Vercel, GitHub Pages, and Supabase deployment guide
├── README.md                    # Technical architecture & module correlation reference (this file)
└── src/
    ├── app/                     # Next.js App Router pages, global styles, and serverless API routes
    │   ├── layout.tsx           # Root HTML shell, metadata, and Google Fonts <link> stylesheet
    │   ├── globals.css          # Dot-grid canvas, washi tape styles, Leaflet theme overrides
    │   ├── icon.svg             # Custom oyster-shell favicon
    │   ├── page.tsx             # Entry route "/" → renders TravelFolderHub
    │   ├── travel/page.tsx      # Workspace route "/travel?id=..." → resolves project & renders PerlaWorkspace
    │   ├── import/page.tsx      # Share import route "/import#trip=..." → decodes & saves shared trips
    │   └── api/
    │       ├── extract/route.ts   # Unwraps URLs + extracts structured Pearl JSON
    │       ├── itinerary/route.ts # Clusters Pearls into geo-ordered multi-day itineraries
    │       ├── recommend/route.ts # Infers TravelVibeProfile + suggests Hidden Pearls along the way
    │       ├── events/route.ts    # Researches date-aware exhibitions, markets, and pop-ups
    │       └── agent/route.ts     # Conversational Perla Assistant (add spots, pin hotel, answer Qs)
    │
    ├── components/              # Client UI components
    │   ├── TravelFolderHub.tsx    # Master directory of all trips, search, create/edit/export/sync
    │   ├── PerlaWorkspace.tsx     # Split-pane trip studio (left rail tabs + right map + inline date picker)
    │   ├── PearlsTab.tsx          # Smart Paste extractor + saved Pearl list with Maps/Embed/Source links
    │   ├── ItineraryTab.tsx       # Pace/focus controls, timely events strip, drag/drop/edit day stops
    │   ├── HiddenPearlsTab.tsx    # Vibe DNA profile + one-click pin for "Along the Way" discoveries
    │   ├── MapCanvas.tsx          # Dynamic no-SSR loader wrapper around LeafletMap
    │   ├── LeafletMap.tsx         # Interactive Leaflet map, custom Pearl/Hotel/Event markers & route lines
    │   ├── HoveringTravelAgent.tsx# Floating "Perla Assistant" drawer anchored to the right side of the map
    │   ├── DateRangePicker.tsx    # Interactive visual calendar range picker + Flexible Days mode
    │   ├── ProjectFormModal.tsx   # Create/Edit trip modal (dates, hotel base auto-pinning, vibe, stamp)
    │   ├── ExportTripModal.tsx    # Google Maps multi-pin link, Google My Maps .kml, Notion .md, PDF print
    │   ├── WorkspaceSyncModal.tsx # Shareable trip URL generator, JSON backup/restore, Supabase status
    │   ├── CityStampIcon.tsx      # 11 custom SVG pastel city stamps + auto-inference by destination
    │   └── PerlaLogo.tsx          # Abstracted jewel-toned oyster shell SVG emblem
    │
    ├── hooks/
    │   └── useTravelProjects.ts # Central React state controller bridging UI actions ↔ storage repository
    │
    ├── lib/                     # Pure business logic, AI clients, parsers, and export utilities
    │   ├── apiClient.ts         # Unified fetch client with automatic static-mode fallback + browser geocoding
    │   ├── gemini.ts            # Singleton @google/genai client wrapper (defaults to gemini-2.5-flash)
    │   ├── schemas.ts           # Zod schemas & JSON Schema descriptors for structured Gemini outputs
    │   ├── urlResolver.ts       # Follows maps.app.goo.gl redirects, parses Google coords/names, Nominatim API
    │   ├── fallbacks.ts         # Deterministic offline/demo engines for extraction, routing, recs, events, agent
    │   ├── itineraryEditor.ts   # Pure immutable transforms for drag/reorder/add/edit/delete + time recalc
    │   ├── exportTrip.ts        # Generators for Google Maps URLs, KML 2.2, Notion Markdown, HTML embeds, PDF
    │   ├── storage.ts           # localStorage persistence layer + legacy v1 → v2 migration
    │   └── workspaceShare.ts    # UTF-8 Base64URL trip encoder/decoder + JSON backup helpers
    │
    ├── data/
    │   ├── seedProjects.ts      # Starter travel folders (Tokyo Drift '26, Seoul Design Weekend, Lisbon)
    │   └── seedPearls.ts        # Pre-populated curated Pearls for starter projects
    │
    └── types/
        └── perla.ts             # Canonical TypeScript interfaces, date helpers, and accent colorway maps
```

---

## 4. Project & Module Correlation Map

Understanding how files collaborate across features:

### A. Routing & Workspace Lifecycle
- **`src/app/page.tsx` → `TravelFolderHub.tsx`** loads all trips from `useTravelProjects()`. Clicking any folder navigates to `/travel?id=<projectId>` (query-param routing is used instead of dynamic `/travel/[id]` so user-created trips work seamlessly on static GitHub Pages).
- **`src/app/travel/page.tsx` → `PerlaWorkspace.tsx`** reads `?id=...` via `useSearchParams()`, resolves the active `TravelProject` from `useTravelProjects()`, and coordinates state across the left sidebar tabs, the map (`MapCanvas`), and the right-side `HoveringTravelAgent`.
- **`src/app/import/page.tsx`** reads `#trip=<base64url>` from the URL hash, decodes it using `workspaceShare.ts`, and saves a copy into `localStorage` via `useTravelProjects().importProjects()`.

### B. State & Data Ownership (`types/perla.ts` ↔ `useTravelProjects.ts` ↔ `storage.ts`)
- Every feature reads and mutates a single canonical data shape: `TravelProject` (defined in `src/types/perla.ts`), which owns `pearls[]`, `hotel`, `itinerary`, `timelyEvents`, `recommendations`, and date/brief metadata.
- `useTravelProjects.ts` is the single mutation hub (`createProject`, `updateProjectBrief`, `addPearl`, `removePearl`, `setHotel`, `setItinerary`, `setTimelyEvents`, `setRecommendations`, `pinHiddenPearl`, `pinTimelyEvent`). Every mutation automatically persists through `travelRepository.saveProjects()` in `src/lib/storage.ts`.

### C. Smart Paste, Maps Links & Hotel Geocoding Pipeline
1. **User pastes a URL or place/hotel name** in `PearlsTab.tsx`, `ProjectFormModal.tsx`, or `HoveringTravelAgent.tsx`.
2. **`apiClient.ts`** sends the payload to `POST /api/extract` or `POST /api/agent`.
3. **Server-side (`urlResolver.ts`)**:
   - `extractUrlFromText()` isolates the link.
   - `resolvePastedUrl()` follows HTTP redirects on shortened `maps.app.goo.gl` links, extracts exact pin coordinates (`!3dLAT!4dLNG`, `/@LAT,LNG`), and reads Google Maps place slugs or `<title>`/`og:title`.
   - `geocodePlaceName()` queries OpenStreetMap Nominatim when coordinates aren't embedded in the URL.
4. **AI Enrichment (`gemini.ts` + `schemas.ts`)**: If `GEMINI_API_KEY` is configured, Gemini enriches the resolved hint into a typed `Pearl` or `HotelStay` validated by Zod. Without an API key, `fallbacks.ts` produces a deterministic structured result merged with the real resolved name/coordinates.
5. **Static GitHub Pages Fallback (`apiClient.ts`)**: If `/api/*` returns HTML/404 (no backend), `apiClient.ts` still parses full Google Maps URLs directly in the browser and calls CORS-enabled Nominatim geocoding before returning.

### D. Itinerary Generation & Manual Drag-and-Drop Editing
- **AI/Algorithmic Generation**: `ItineraryTab.tsx` → `buildItineraryApi()` → `POST /api/itinerary` (or `fallbackBuildItinerary()` in `fallbacks.ts`). Supports three paces:
  - `Relaxed`: 3–4 stops (`10:00` start, `30m` transit buffers)
  - `Balanced`: 5–6 stops (`09:30` start, `20m` buffers)
  - `Packed`: 7–10+ full-day stops (`08:30 – 23:00`, `15m` buffers; automatically weaves nearby neighborhood gems & meal/nightcap anchors if saved Pearls don't yet fill the day)
- **Manual Editing**: Dragging a stop within a day, dropping it onto another Day tab, adding an unscheduled Pearl, editing dwell/tips, or deleting a stop invokes pure functions in `src/lib/itineraryEditor.ts`, which automatically recalculates sequential `timeBlock` windows and Haversine walk/transit estimates while updating the map polylines in real time.

### E. Map Visualization (`MapCanvas.tsx` → `LeafletMap.tsx`)
- `MapCanvas.tsx` uses `next/dynamic(..., { ssr: false })` because Leaflet requires browser `window`/`document` APIs.
- `LeafletMap.tsx` subscribes to `project.pearls`, `project.hotel`, `project.itinerary`, `activeDayFilter`, and `selectedPearlId` from `PerlaWorkspace.tsx`:
  - Renders numbered Pearl pins (colored by itinerary day when an itinerary exists), a dedicated gold **Hotel Base** marker, and dashed route polylines.
  - Clicking any card in the left rail triggers `map.closePopup()` + smooth `map.flyTo()` onto that pin.

### F. Export & External Links (`exportTrip.ts` + `ExportTripModal.tsx`)
- `buildSinglePinGoogleMapsUrl(name, lat, lng, neighborhood)` generates Business Place Card search links (`https://www.google.com/maps/search/?api=1&query=...`) used by Pearl cards, Hotel popups, and Markdown exports.
- `buildGoogleMapsTripUrl()` builds multi-waypoint Google Maps routes starting from your Hotel Base.
- `buildGoogleMyMapsKml()` exports a standards-compliant KML 2.2 file with folders for Hotel Base, Saved Pearls, and Timely Events (preserving full descriptions on every pin).
- `buildNotionMarkdown()` and `openPrintablePdfJournal()` generate copy-paste Notion journals and print-styled PDF sheets.

---

## 5. Dual Deployment Modes

| Mode | Trigger | API Routes (`/api/*`) | Where to Use |
| :--- | :--- | :--- | :--- |
| **Full-Stack Server** | `npm run dev` / `npm run build` | Active (Gemini AI + `maps.app.goo.gl` server redirect unwrapper) | Local development, **Vercel** |
| **Static Export** | `GITHUB_PAGES=true npm run build` | Stripped during CI (`deploy-pages.yml`); uses `apiClient.ts` browser fallback + Nominatim | **GitHub Pages** (`https://ysunaw.github.io/perla/`) |

> **Tip:** You can connect a static GitHub Pages frontend to a live Vercel API backend by setting `NEXT_PUBLIC_API_BASE_URL=https://your-app.vercel.app` as a repository variable in GitHub Actions. See [`DEPLOY.md`](./DEPLOY.md) for full instructions.

---

## 6. Local Quick Start

```bash
# 1. Install dependencies (Node 18+ recommended)
npm install

# 2. Configure optional environment variables
cp .env.example .env.local
# Add GEMINI_API_KEY=... for live Gemini 2.5 Flash AI responses

# 3. Run the development server
npm run dev
# Open http://localhost:3000

# 4. Typecheck & production build
npm run typecheck
npm run build
```
