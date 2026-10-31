import { create } from 'zustand';

import type Lenis from 'lenis';

interface ExperienceState {
  experienceStarted: boolean;
  loadingProgress: number;
  activeSection: string;
  scrollProgress: number;
  scrollVelocity: number;
  soundEnabled: boolean;
  lenis: Lenis | null;
  formOpen: boolean;

  /* ============================================================
   * SIX-SCENE STORY RUNWAY STATE (CHUNK 2)
   * ============================================================ */
  storyProgress: number;
  activeSceneIndex: number;
  activeSceneId: string;
  sceneLocalProgress: number;
  sceneProgresses: number[];
  scene03MobileIndex: number;
  scene04MobileStep: number;
  scene05MobileIndex: number;

  startExperience: () => void;
  setLoadingProgress: (progress: number) => void;
  setActiveSection: (section: string) => void;
  setScrollProgress: (progress: number) => void;
  setScrollVelocity: (velocity: number) => void;
  toggleSound: () => void;
  setLenis: (lenis: Lenis | null) => void;
  setFormOpen: (open: boolean) => void;

  setStoryProgress: (progress: number) => void;
  setActiveScene: (index: number, id?: string) => void;
  setSceneLocalProgress: (progress: number) => void;
  setStoryMetrics: (metrics: Partial<ExperienceState>) => void;
  setScene03MobileIndex: (index: number) => void;
  setScene04MobileStep: (step: number) => void;
  setScene05MobileIndex: (index: number) => void;
}

export const useExperienceStore =
  create<ExperienceState>((set) => ({
    experienceStarted: false,
    loadingProgress: 0,
    activeSection: 'hero',
    scrollProgress: 0,
    scrollVelocity: 0,
    soundEnabled: false,
    lenis: null,
    formOpen: false,

    /* Story Runway initial state */
    storyProgress: 0,
    activeSceneIndex: 0,
    activeSceneId: 'scene-01',
    sceneLocalProgress: 0,
    sceneProgresses: [0, 0, 0, 0, 0, 0],
    scene03MobileIndex: 0,
    scene04MobileStep: 0,
    scene05MobileIndex: 0,

    startExperience: () =>
      set({
        experienceStarted: true,
      }),

    setLoadingProgress: (progress) =>
      set({
        loadingProgress: Math.max(0, Math.min(100, progress)),
      }),

    setActiveSection: (section) =>
      set({
        activeSection: section,
      }),

    setScrollProgress: (progress) =>
      set({
        scrollProgress: Math.max(0, Math.min(1, progress)),
      }),

    setScrollVelocity: (velocity) =>
      set({
        scrollVelocity: Math.max(0, velocity),
      }),

    toggleSound: () =>
      set((state) => ({
        soundEnabled: !state.soundEnabled,
      })),

    setLenis: (lenis) =>
      set({
        lenis,
      }),

    setFormOpen: (open) =>
      set({
        formOpen: open,
      }),

    setStoryProgress: (progress) =>
      set({
        storyProgress: Math.max(0, Math.min(1, progress)),
      }),

    setActiveScene: (index, id) =>
      set({
        activeSceneIndex: index,
        activeSceneId: id ?? `scene-0${index + 1}`,
      }),

    setSceneLocalProgress: (progress) =>
      set({
        sceneLocalProgress: Math.max(0, Math.min(1, progress)),
      }),

    setStoryMetrics: (metrics) =>
      set((state) => ({
        ...state,
        ...metrics,
      })),
      
    setScene03MobileIndex: (index) =>
      set({
        scene03MobileIndex: Math.max(0, Math.min(5, index)),
      }),

    setScene04MobileStep: (step) =>
      set({
        scene04MobileStep: Math.max(0, Math.min(3, step)),
      }),

    setScene05MobileIndex: (index) =>
      set({
        scene05MobileIndex: Math.max(0, Math.min(2, index)),
      }),
  }));