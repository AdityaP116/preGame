export const HERO_SCENE_CONFIG = {
  camera: {
    desktop: {
      position: [0, 1.35, 8] as const,
      fov: 42,
      near: 0.1,
      far: 100,
    },

    mobile: {
      position: [0, 1.25, 9.3] as const,
      fov: 46,
      near: 0.1,
      far: 100,
    },
  },

  particles: {
    desktop: 150,
    mobile: 55,
    spread: 18,
  },

  floor: {
    y: -1.45,
  },

  lighting: {
    ambient: 0.09,
    redIntensity: 15,
    whiteIntensity: 3.2,
  },
} as const;