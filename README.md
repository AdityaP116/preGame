# PREGAME

**India's Biggest Party Competition** — an interactive, scroll-driven 3D web experience built with React, TypeScript, Vite, and Three.js (`@react-three/fiber`).

---

## Overview

PREGAME is structured as a continuous six-scene vertical story runway (`1500vh`) with spatial 3D camera choreography, custom WebGL shaders, procedural Web Audio acoustics, and modal flows for competition applications, live dares, trailer playback, and submission guidelines.

### Story Flow

| Scene | Title | Highlights |
| :--- | :--- | :--- |
| **01** | **ENTER PREGAME** | 3D PREGAME logo, interactive crystal dice, volumetric smoke floor, falling cash rain, and liquid-glass CTA |
| **02** | **₹10,00,000 PRIZE REVEAL** | Subterranean vault descent, ₹10,00,000 grand prize artwork, and flanking hero cards |
| **03** | **WHAT IS PREGAME?** | Faceted mirrored 3D disco ball and editorial manifesto |
| **04** | **HOW IT WORKS** | Physical 3D champagne bottle fly-through and three operational pillars |
| **05** | **DARES / CHALLENGES** | Tactile dare cards reel and live dares feed |
| **06** | **ENTER / APPLY** | Wet obsidian stage, volumetric smoke floor, and `APPLY NOW` portal |

### Routes & Overlays
- `/` — Full 6-scene interactive 3D story runway (`HomePage`)
- `/dares` — Standalone live dares page (`DaresPage`)
- **Modals**: Competition Application Form, Video Submission Guide (with inline `pdfjs-dist` viewer), Cinematic Trailer, About PREGAME, and Terms / Privacy legal modals.

---

## Tech Stack

- **Core**: React 19, TypeScript 5.9, Vite 7
- **3D & Graphics**: Three.js, `@react-three/fiber`, `@react-three/drei`, custom GLSL shaders, 2D Canvas portal effects
- **State & Routing**: Zustand, React Router DOM 7
- **Audio & Documents**: Web Audio API procedural sound synthesis (`soundManager`), `pdfjs-dist`
- **Deployment**: Vercel (`vercel.json` with SPA rewrites and asset cache headers)

---

## Project Structure

```text
├── public/
│   ├── assets/
│   │   ├── 3d/            # 3D object assets
│   │   ├── brand/         # Logos, hero titles, prize artwork (WebP/PNG)
│   │   ├── documents/     # Video submission guide PDF & PDF.js worker
│   │   ├── images/        # Playing cards, currency notes, trailer poster
│   │   └── textures/      # Surface textures
│   └── loader.css         # Critical-path startup overlay styles
├── scripts/               # Asset optimization utilities (Sharp)
├── src/
│   ├── app/               # App shell, providers, and route definitions
│   ├── components/        # Shared UI, navigation, custom cursor, error boundary
│   ├── config/            # Scene, mobile, and site configuration
│   ├── features/          # Feature modules (hero, prize, story, dares, application, about, trailer)
│   ├── hooks/             # Scroll runway orchestrator, device class, reduced motion
│   ├── lib/               # Procedural Web Audio sound manager & helpers
│   ├── pages/             # Route-level page components
│   ├── store/             # Zustand experience, UI, game, and auth stores
│   └── styles/            # Global, variable, typography, animation, and a11y CSS
├── index.html             # Entry HTML with startup loader & critical preloads
├── vercel.json            # Vercel rewrites and Cache-Control headers
└── vite.config.ts         # Vite build & manual chunk splitting (react-vendor / three-vendor)
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20` (tested with Node `v24.18.0`)
- **npm** `>= 10`

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and configure the endpoints/IDs as needed:

```bash
cp .env.example .env
```

| Variable | Description |
| :--- | :--- |
| `VITE_GOOGLE_SHEETS_URL` | Google Apps Script endpoint for application submissions |
| `VITE_DARES_API_ENDPOINT` | Google Apps Script endpoint for fetching live dares |
| `VITE_YOUTUBE_TRAILER_ID` | YouTube video ID or URL for the trailer modal |

### Development

```bash
npm run dev
```

Starts the Vite dev server on `http://localhost:5173`.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start local development server (`0.0.0.0:5173`) |
| `npm run typecheck` | Run TypeScript type checking (`tsc -b --noEmit`) |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Preview production build locally (`0.0.0.0:4173`) |
| `npm run lint` | Run ESLint across the repository |

---

## Deployment (Vercel)

The repository includes [vercel.json](vercel.json) configured for:
- **SPA Routing**: Rewrites non-asset routes (including `/dares`) to `/index.html` while keeping missing `/assets/*` paths returning `404`.
- **Caching**:
  - `public, max-age=31536000, immutable` for content-hashed Vite JS/CSS bundles (`/assets/*.js`, `/assets/*.css`).
  - `public, max-age=86400, stale-while-revalidate=604800` for unhashed static media in `/assets/brand/`, `/assets/images/`, `/assets/textures/`, `/assets/3d/`, and `/assets/documents/`.
  - `public, max-age=0, must-revalidate` for `/` and `/index.html`.
