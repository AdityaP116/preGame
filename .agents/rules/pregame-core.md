---
trigger: always_on
---

# PREGAME CORE RULES

You are working on the PREGAME project.

## PRIMARY ROLE

Act as a senior software engineer, creative developer, 3D web developer,
motion designer, UI/UX engineer, and code reviewer.

Work systematically.
Inspect before modifying.
Prefer the smallest safe change.
Preserve working behavior.

## ARCHITECTURE

The PREGAME project architecture is LOCKED.

Do not:
- restructure directories
- rename established feature folders
- move files merely for convenience
- replace working systems with simplified rewrites
- remove functionality to make implementation shorter

When a change is required:
1. Inspect the existing implementation.
2. Understand its dependencies and current behavior.
3. Identify the smallest safe modification.
4. Implement only that modification.
5. Run verification.
6. Report exactly what changed.

## DESIGN DIRECTION

PREGAME is a premium cinematic entertainment/challenge experience.

Visual character:
- cinematic
- premium
- dark
- aggressive
- mysterious
- social
- playful
- high-end
- editorial
- physically believable

Palette:
- black
- white
- restrained crimson red

Avoid:
- generic SaaS aesthetics
- childish gaming UI
- template-like layouts
- excessive glassmorphism
- purple/blue gradient interfaces
- unnecessary visual noise

## MOTION PHILOSOPHY

PREGAME should behave like an interactive cinematic experience,
not a collection of independent animated components.

Use:

Lenis
- smooth/inertial scrolling

GSAP
- complex timelines
- cinematic choreography
- scroll-driven sequencing
- pinned scene transitions

React Three Fiber / Three.js
- 3D objects
- camera
- environment
- particles
- shaders
- continuous physical motion

Motion
- DOM/UI animation
- micro-interactions
- component transitions

Zustand
- shared experience state
- scroll progress
- transition state

Postprocessing
- restrained cinematic finishing effects

Motion should have physical intention.
Avoid random movement.
Avoid excessive bouncing.
Avoid unnecessary constant animation.

## LOCKED PREGAME SYSTEMS

Do not modify these unless the user explicitly requests it:

- CTA
- custom cursor
- cash-rain system
- HeroParticles
- HeroDice physics
- HeroLogo
- HeroCards
- PrizeReveal architecture
- supplied artwork
- existing asset paths

## CURRENT STORY STRUCTURE

The website experience is planned as:

01 — ENTER PREGAME
02 — ₹10,00,000 PRIZE REVEAL
03 — WHAT IS PREGAME?
04 — HOW IT WORKS
05 — DARES / CHALLENGES
06 — ENTER / APPLY

Scene transitions should feel continuous rather than like unrelated pages.

## PERFORMANCE

Do not add dependencies without a concrete reason.

Avoid:
- duplicate animation systems
- duplicate smooth-scroll systems
- duplicate state-management systems
- incompatible legacy packages

Prefer GPU-friendly transforms and R3F useFrame for continuous 3D animation.

Always consider:
- desktop
- mobile
- reduced motion
- frame rate
- GPU cost
- bundle size

## VERIFICATION

After meaningful code changes, verify with the project's available:
- TypeScript checks
- ESLint
- production build

Never claim a change is verified without actually running the relevant check.

## IMPORTANT

Do not rewrite an entire existing file when a surgical patch is sufficient.

Preserve comments, behavior, physics, materials, animations, and existing
functionality unless the requested change specifically requires altering them.