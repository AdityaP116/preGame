# PREGAME FRONTEND MASTER SPECIFICATION

> **Status:** Authoritative & Locked  
> **Target Audience:** Lead Creative Engineers, 3D Web Developers, Motion Designers, and AI Coding Agents  
> **Scope:** Entire PREGAME Frontend Interactive Experience  
> **Rule:** Do NOT modify application source code or install dependencies when reading or initializing this brief. Future agents must follow this document as the canonical single source of truth.

---

## 1. PROJECT VISION & QUALITY BAR

**PREGAME** is an interactive 3D cinematic entertainment and challenge experience built around a **₹10,00,000 Grand Prize**.

- **Not a standard website:** PREGAME is **not** a generic landing page, gaming template, corporate SaaS platform, or typical web portfolio with scattered animations.
- **One Continuous Interactive Film:** The experience behaves as a single unbroken virtual world. The user travels through an editorial, atmospheric 3D environment driven by smooth inertial scroll.
- **₹10,00,000 Quality Bar:** The entire presentation must look and feel ultra-premium, expensive, and physically believable. Prioritize composition, scale, hierarchy, depth, negative space, and material response over cheap visual clutter.

---

## 2. THE 6-SCENE NARRATIVE RUNWAY

The experience unfolds across six continuous scenes along a unified spatial timeline:

```
[01 — ENTER PREGAME]
        │
        ▼ (Spatial Camera & Object Descent)
[02 — ₹10,00,000 PRIZE REVEAL]
        │
        ▼ (Continuous Spatial Transition)
[03 — WHAT IS PREGAME?]
        │
        ▼
[04 — HOW IT WORKS]
        │
        ▼
[05 — DARES / CHALLENGES]
        │
        ▼
[06 — ENTER / APPLY]
```

### Scene Descriptions:
1. **01 — ENTER PREGAME:** The gateway hook. Hero branding, iconic rotating cards, floating dice, atmospheric depth, and immediate ambient cash rain setting an intense, mysterious tone.
2. **02 — ₹10,00,000 PRIZE REVEAL:** The financial stakes. The grand prize is discovered directly below the Hero in the same physical space. Dramatic scale, high-impact typography, and currency density.
3. **03 — WHAT IS PREGAME?:** The manifesto. Editorial narrative explaining the ethos, danger, competition, and cultural phenomenon of PREGAME.
4. **04 — HOW IT WORKS:** The mechanics. Step-by-step physical or spatial breakdown of rounds, selection, stakes, and progression.
5. **05 — DARES / CHALLENGES:** The visceral tension. Showcase of high-octane dares, community voting, user submissions, and dare cards with tactile micro-interactions.
6. **06 — ENTER / APPLY:** The climactic action. High-conversion interactive portal to claim entry, submit profiles, or lock in participation.

---

## 3. SPATIAL TRANSFORMATION: HERO → PRIZE REVEAL

The Hero to ₹10,00,000 Prize transition is a **physical spatial movement**, NOT an on-screen reveal or modal trigger.

### Correct Behavior:
- **Physical Coordinates:** The ₹10,00,000 prize physically exists in the 3D world **below** the Hero.
- **Scroll Movement:**
  1. User initiates scroll down.
  2. The `PREGAME` Hero logo travels upward and exits the top of the viewport.
  3. The 3D camera tracks down/forward through the **same** environment.
  4. The user scrolls into the prize coordinate space.
  5. The ₹10,00,000 typographic and 3D visual anchors rise into the viewport from below.
  6. The cards follow this spatial travel, maintaining continuous physical presence and settling into their Prize Reveal positions.
- **Strict Prohibitions:**
  - Never use modals, dialog popups, overlay screens, or fade-to-black scene cuts.
  - Never teleport objects or jump camera positions instantaneously.
  - Never treat Scene 02 as a separate page; it is the natural subterranean continuation of Scene 01.

---

## 4. GLOBAL CONTINUITY (LOCKED SYSTEMS)

The following systems are **perpetual and locked across the entire experience**. They must run continuously without state reset across all 6 scenes.

### 1. ₹500 Cash Rain (`MoneyField` / Currency Physics)
- **Continuous Lifecycle:** Active across all 6 scenes from start to finish.
- **Strict Invariants:**
  - **Never fade out** during scene transitions.
  - **Never stop, freeze, or reset** bill positions.
  - **Never teleport** bills when crossing scroll thresholds.
  - **Never alter density** to fake a transition.
  - Bills flutter, rotate, and fall with consistent physical gravity and drag.

### 2. Ambient Atmosphere & World Floor
- **HeroParticles:** Ambient particulate matter/dust floating through light cones remains alive everywhere.
- **Environment & Stage Floor:** The dark reflective obsidian/chrome ground plane extends through the spatial runway.
- **Lighting & Mist:** Atmospheric volumetrics and key directional rims stay coherent, adjusting tone and intensity smoothly via scroll triggers rather than discrete toggles.

### 3. The Interactive Cards (`HeroCards`)
- Two supplied physical cards representing the core brand artifacts.
- **Physical Construction:** Preserved geometry, metallic edge bevels, and texture fidelity.
- **Continuous Opposing Rotation:** Card A and Card B maintain counter-rotational rhythm along designated axes.
- **Backside Protection:** Proper double-sided rendering with designated artwork on both faces.
- **Touch / Pointer Inertia:**
  - Pointer down / drag accelerates card rotation smoothly.
  - Release transfers velocity into inertial coasting and natural damping back to base rotation.
  - **Zero snapping, zero jarring stops, zero instant resets.**

---

## 5. EXISTING SYSTEMS: PRESERVE & EXTEND

The following existing components form the foundational bedrock of PREGAME. **Do not replace or discard them**; extend, orchestrate, and refine them:

| System | Role & Responsibilities | Preservation Directives |
| :--- | :--- | :--- |
| `HeroLogo` | Primary 3D/SVG brand mark | Retain typographic form, animate along spatial Y-axis on scroll. |
| `HeroDice` | Floating 3D chrome dice with physics | Maintain realistic specular reflections and micro-tumbling. |
| `HeroCards` | Dual interactive brand cards | Keep opposing rotation, backside artwork, and touch inertia. |
| `MoneyField` | ₹500 currency particle field | Locked perpetual animation loop across all scenes. |
| `HeroParticles` | Atmospheric floating dust/embers | Ensure low draw-call instanced rendering across runway. |
| `PrizeReveal` | ₹10,00,000 spatial scene | Maintain grand typography and spatial arrival from below Hero. |
| `HeroCamera` | Unified R3F virtual camera | Single camera orchestrating the continuous vertical flight path. |
| `HeroEnvironment` | World HDR, reflections, shadows | Dark cinematic tone with realistic specular highlights. |
| `HeroLighting` | Key, rim, fill, and volumetric lights | Coordinated light sweeps reacting to scroll velocity. |
| `HeroAtmosphere` | Ground fog, depth falloff | Seamless depth cueing preventing visible clipping edges. |
| `HeroCTA` | Primary call to action | High-contrast editorial button with tactile hover physics. |
| `CustomCursor` | Desktop interactive pointer | Smooth lagging follower with contextual magnetic snap states. |

---

## 6. TECHNOLOGY & MOTION STACK

The architecture is locked to a single coordinated technology stack. **Zero duplication of responsibilities.**

```
┌─────────────────────────────────────────────────────────────┐
│                      LENIS SMOOTH SCROLL                    │
│             (Single global scroll driver & velocity)         │
└──────────────────────────────┬──────────────────────────────┘
                               │
       ┌───────────────────────┴───────────────────────┐
       ▼                                               ▼
┌──────────────────────────────┐        ┌──────────────────────────────┐
│     GSAP + SCROLLTRIGGER     │        │       ZUSTAND STORE          │
│  (Timeline choreography,     │───────▶│ (Normalized scroll progress, │
│   pinning, section scrubbing)│        │  velocity, active scene ID)  │
└──────────────┬───────────────┘        └──────────────┬───────────────┘
               │                                       │
       ┌───────┴───────────────────────┐               │
       ▼                               ▼               ▼
┌──────────────────────────────┐ ┌──────────────────────────────┐
│       R3F / THREE.JS         │ │          MOTION (DOM)        │
│ (Single Canvas, 3D camera,   │ │ (Editorial text reveals, UI  │
│  materials, lighting, inst.) │ │  overlays, micro-animations) │
└──────────────┬───────────────┘ └──────────────────────────────┘
               │
               ▼
┌──────────────────────────────┐
│        POSTPROCESSING        │
│ (Restrained bloom, vignette, │
│  film grain, chromatic abr.) │
└──────────────────────────────┘
```

### Tool Roles:
- **Lenis:** Single inertial scroll controller. Feeds delta and velocity to GSAP and Zustand.
- **GSAP & ScrollTrigger:** Drives master timeline, pinned camera sections, and synchronized scene coordinates.
- **React Three Fiber (R3F) & Drei:** Renders the 3D scene inside a **single WebGL Canvas**.
- **Motion (framer-motion):** Drives DOM-level editorial text reveals, navigation chrome, and UI micro-interactions.
- **Zustand:** Central motion store holding normalized `scrollProgress` (0.0 to 1.0), `scrollVelocity`, and `activeSceneIndex`.
- **@use-gesture/react:** Handles multi-touch and pointer inertia for card manipulation.
- **Postprocessing:** Subtle cinematic tone mapping, film grain, and restrained glow.

### Architectural Invariants:
1. **Exactly ONE Lenis instance** attached to the window.
2. **Exactly ONE R3F Canvas** covering the viewport (`position: fixed`).
3. **Exactly ONE GSAP RAF loop** integrated with Lenis and Three.js ticker.
4. **No competing CSS scroll-behavior** (`scroll-behavior: smooth` must NOT be enabled when Lenis is active).
5. **No duplicate state stores** for scroll tracking.

---

## 7. DESIGN SYSTEM & AESTHETIC DIRECTIVES

### Visual Character:
- **Cinematic & Editorial:** Dramatic lighting ratios, confident typography, bold negative space.
- **Dark, Aggressive, Mysterious:** High contrast, deep obsidian shadows, restrained crimson highlights.
- **Social & Playful:** Interactive physical elements (dice, cards, cash) invite touch without feeling childish.

### Color Palette:
- **Obsidian Black (`#050505` / `#0A0A0A`):** Dominant surface backdrop (85%+).
- **Pure / Off-White (`#FFFFFF` / `#E5E5E5`):** Razor-sharp typography and high-priority UI.
- **Restrained Crimson Red (`#E50914` / `#C8102E`):** Surgical accents, badges, tension markers, and CTA rims.
- **Subdued Metallic Grays (`#1F1F1F`, `#333333`, `#888888`):** Dividers, card edges, and secondary labels.

### Materials & Textures:
- Polished chrome and brushed gunmetal.
- Obsidian / dark smoked glass with specular reflections.
- Tactile paper/polypropylene textures on ₹500 banknotes and dare cards.
- **Forbidden Aesthetics:** Cheap purple/cyan gradients, generic SaaS neon glows, flat Bootstrap cards, cartoonish video-game HUDs.

---

## 8. MOTION HIERARCHY & VELOCITY DYNAMICS

All movement adheres to a 4-tier kinetic hierarchy:

1. **Fast (Foreground / Editorial):**  
   HUD labels, split-text character reveals, cursor tracking, button hover micro-interactions (150ms – 300ms).
2. **Medium (Primary Objects & Camera):**  
   Camera dolly/truck coordinates, card spatial travel, 3D headline arrivals (600ms – 1200ms with custom cubic easings or direct scroll scrub).
3. **Slow (Environment & Lighting):**  
   Ambient volumetric light drift, background fog shifts, soft color-temperature transitions.
4. **Continuous (Perpetual Ambient Loop):**  
   ₹500 cash rain flutter, dust motes, card counter-rotations.

### Scroll Velocity Dynamics:
- **Low Velocity:** Smooth, deliberate camera glide. Pristine typography legibility.
- **High Velocity (Whip Scroll):** Camera dynamically pulls back slightly (+FOV), subtle motion blur/chromatic fringe increases, cash tilts along the velocity vector.
- **Release:** Lenis inertial damping smoothly decelerates the camera to rest with zero overshoot snapping.

---

## 9. RESPONSIVE DESIGN SPECIFICATIONS

Mobile is an equal priority, not an afterthought.

| Form Factor | Viewport Range | Camera & Layout Adjustments |
| :--- | :--- | :--- |
| **Small Mobile** | 360px – 390px | Narrower camera FOV (adjust Z-offset to prevent card cropping); stacked editorial typography; touch card swipe with enhanced friction. |
| **Standard Mobile**| 390px – 430px | Standard mobile framing; touch-optimized 44px+ hit targets; reduced particle count for battery preservation. |
| **Tablet** | 768px – 1024px | Hybrid touch-pointer layout; dynamic two-column editorial reveals. |
| **Desktop** | 1280px – 2560px+ | Full cinematic widescreen; multi-layer parallax; magnetic custom cursor; high-spec postprocessing. |

---

## 10. PERFORMANCE BUDGETS & OPTIMIZATION INVARIANTS

**Core Directive:** *Do not optimize the project into mediocrity.* Protect visual and motion fidelity through intelligent engineering:

- **60 FPS Baseline:** Consistent 60 FPS on mid-tier mobile and modern desktop.
- **Draw Calls:** Keep Three.js draw calls under **50** per frame using `InstancedMesh` for cash bills (`MoneyField`) and particles (`HeroParticles`).
- **Texture Budgets:** Pre-compressed WebP/KTX2 textures; max resolution 2048x2048 for key hero assets.
- **React Render Decoupling:** Never store per-frame scroll coordinates in standard React state. Use Zustand vanilla store subscriptions or direct Three.js `useFrame` mutations to bypass React reconciliation.
- **Postprocessing Restraint:** Single multi-pass effect composer; avoid expensive screen-space reflections (SSR) or complex depth-of-field passes on mobile.

---

## 11. BROWSER VERIFICATION & QA PROTOCOL

Every modification must be verified using the **Chrome DevTools MCP**:

1. **Console Auditing:** Verify zero WebGL shader warnings, zero React hydration errors, and zero missing asset 404s.
2. **Visual Inspection:** Take high-resolution screenshots of Scene 01, the Scene 01 → Scene 02 transition, and subsequent scenes across both desktop and mobile viewports.
3. **Frame Rate & Memory Check:** Ensure no memory leaks upon continuous scrolling back and forth.

---

## 12. SEQUENTIAL 12-CHUNK IMPLEMENTATION ROADMAP

Work must proceed strictly **ONE CHUNK AT A TIME**. Never automatically start the next chunk without explicit approval and verification.

```
┌─────────────────────────────────────────────────────────────┐
│                   THE 12 EXECUTION CHUNKS                   │
├─────────────────────────────────────────────────────────────┤
│  01. Hero → Prize Spatial-Scroll Transformation             │
│  02. Master Six-Scene Runway & Shared State Architecture    │
│  03. Scene 03: "What is PREGAME?" Implementation            │
│  04. Scene 04: "How It Works" Implementation                │
│  05. Scene 05: "Dares / Challenges" Implementation          │
│  06. Scene 06: "Enter / Apply" Implementation               │
│  07. Global Camera & Environment Choreography Polish        │
│  08. Editorial Typography & DOM Motion Polish               │
│  09. Touch & Pointer Interaction Polish                     │
│  10. Mobile Refinement & Viewport Calibration               │
│  11. Performance Optimization & Draw Call Budgeting         │
│  12. Final Cinematic QA, Visual Polish & Release            │
└─────────────────────────────────────────────────────────────┘
```

### Strict Agent Chunk Execution Protocol:
For every assigned chunk:
1. **Inspect** only the files directly relevant to that chunk.
2. **Plan & Confirm** the smallest safe change that achieves the goal without breaking locked systems.
3. **Implement** surgically (preserve existing physics, materials, and comments).
4. **Typecheck & Build** (`npm run build` or `npx tsc --noEmit`).
5. **Browser QA** via Chrome DevTools MCP (test scroll, inspect console, capture screenshots).
6. **Report** exact changes and verification results.
7. **STOP** and wait for user review before moving to the next chunk.

---

## 13. FINAL GUIDING PRINCIPLE

> **"Do not optimize the project into mediocrity."**
> 
> The objective is the strongest, most thrilling, uncompromising cinematic frontend possible for PREGAME. Preserve stability, respect established architecture, and deliver an interactive experience truly worthy of ₹10,00,000.
