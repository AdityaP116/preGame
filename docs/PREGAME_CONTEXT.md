# PREGAME PROJECT CONTEXT

## Project

PREGAME — premium cinematic interactive entertainment/challenge website.

## Core Stack

- React
- TypeScript
- Vite
- React Three Fiber
- Three.js
- @react-three/drei
- GSAP
- Motion
- Lenis
- Zustand
- @react-three/postprocessing
- @use-gesture/react

## Motion Architecture

DOM/UI:
Motion

Cinematic sequencing:
GSAP

Smooth scrolling:
Lenis

3D:
React Three Fiber + Three.js

3D utilities:
Drei

Global experience state:
Zustand

Cinematic postprocessing:
@react-three/postprocessing

## Current Page Story

01 — ENTER PREGAME
02 — ₹10,00,000 PRIZE REVEAL
03 — WHAT IS PREGAME?
04 — HOW IT WORKS
05 — DARES / CHALLENGES
06 — ENTER / APPLY

## Locked Existing Systems

CTA:
Complete. Do not modify unless explicitly requested.

Custom cursor:
Two-element system. Main dot follows exact pointer position.
Single outer ring follows with natural delay and settles directly over dot.
No extra dots/rings/offsets.

Cash rain:
Continuous ₹500-note system. Must not be reset, faded, or replaced during
hero/prize transitions.

Hero particles:
Continuous particle system. Existing behavior must be preserved.

Hero dice:
Existing physics, materials, hover/click behavior and motion must be preserved.

Hero logo:
Existing shader-based logo implementation must be preserved unless a
specific requested change requires modification.

Hero cards:
Exactly two supplied card artworks. Existing behavior and assets must be preserved.

Prize reveal:
Existing prize transition architecture and supplied artwork must be preserved.

## Design Language

Premium cinematic dark environment.

Black-dominant palette.
White typography.
Crimson red used as controlled lighting/accent.

Materials should feel physical:
chrome, metal, glass, obsidian and realistic surfaces where appropriate.

## Development Philosophy

Inspect first.
Plan before implementation.
Make the smallest safe change.
Never restructure the project merely to solve a local problem.
Verify after implementation.
Prefer reusable systems over duplicated logic.
