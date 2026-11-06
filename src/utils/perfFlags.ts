/**
 * TEMPORARY DEV-ONLY PERFORMANCE FLAGS
 *
 * Usage: Add ?perf=no-particles,no-dice,no-cards,... to the URL
 *
 * Supported flags:
 *   no-particles   - Disable HeroParticles
 *   no-dice        - Disable HeroDice (DiceFadeWrapper)
 *   no-cards       - Disable HeroCards
 *   no-logo        - Disable HeroLogo
 *   no-lighting    - Disable HeroLighting (use ambient only)
 *   no-atmosphere  - Disable HeroAtmosphere
 *   no-environment - Disable HeroEnvironment
 *   no-money       - Disable MoneyTransition/MoneyField
 *   no-prize       - Disable PrizeReveal
 *   no-fog         - Disable fog
 *   no-warmup      - Disable GpuWarmup
 *   no-portal      - Disable HeroPortalCanvas (2D CTA canvas)
 *   no-backdrop    - Remove backdrop-filter from loader overlay
 *   half-dpr       - Force DPR to 1.0
 *   render-info    - Log renderer.info every 60 frames
 *
 * TODO: Remove this file before production deploy.
 */

let _flags: Set<string> | null = null;

function getFlags(): Set<string> {
  if (_flags !== null) return _flags;
  _flags = new Set<string>();
  if (typeof window === 'undefined') return _flags;
  try {
    const params = new URLSearchParams(window.location.search);
    const perfParam = params.get('perf');
    if (perfParam) {
      for (const flag of perfParam.split(',')) {
        const trimmed = flag.trim().toLowerCase();
        if (trimmed) _flags.add(trimmed);
      }
    }
  } catch {
    // Ignore URL parsing errors
  }
  return _flags;
}

export function hasPerfFlag(flag: string): boolean {
  return getFlags().has(flag);
}

export function hasPerfFlags(): boolean {
  return getFlags().size > 0;
}

export function getPerfFlagsList(): string[] {
  return Array.from(getFlags());
}

