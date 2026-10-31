import type Lenis from 'lenis';

let globalLenis: Lenis | null = null;

export function getLenis(): Lenis | null {
  return globalLenis;
}

export function setGlobalLenis(lenis: Lenis | null): void {
  globalLenis = lenis;
}
