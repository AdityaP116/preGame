import { create } from 'zustand';

export type ModalType = 'dares' | 'about' | 'apply' | 'trailer' | 'terms' | 'privacy' | 'video-guide';

export const VALID_MODALS: readonly ModalType[] = [
  'dares',
  'about',
  'apply',
  'trailer',
  'terms',
  'privacy',
  'video-guide',
];

export const STORAGE_MODAL_KEY = 'pregame_active_modal';

export function getInitialModal(): string | null {
  if (typeof window === 'undefined') return null;

  // 1. URL hash takes priority on refresh / direct link
  const rawHash = window.location.hash.replace(/^#/, '');
  if (VALID_MODALS.includes(rawHash as ModalType)) {
    return rawHash;
  }

  // 2. Check sessionStorage if hash is not a modal
  try {
    const saved = sessionStorage.getItem(STORAGE_MODAL_KEY);
    if (saved && VALID_MODALS.includes(saved as ModalType)) {
      return saved;
    }
  } catch {
    // sessionStorage not available or restricted
  }

  return null;
}

interface UIState {
  menuOpen: boolean;
  activeModal: string | null;
  isLoading: boolean;

  setMenuOpen: (open: boolean) => void;
  setActiveModal: (modal: string | null, options?: { skipHistory?: boolean }) => void;
  setLoading: (loading: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  menuOpen: false,
  activeModal: getInitialModal(),
  isLoading: false,

  setMenuOpen: (open) =>
    set({
      menuOpen: open,
    }),

  setActiveModal: (modal, options) => {
    const valid = modal && VALID_MODALS.includes(modal as ModalType) ? modal : null;

    if (typeof window !== 'undefined') {
      try {
        if (valid) {
          sessionStorage.setItem(STORAGE_MODAL_KEY, valid);
          const targetHash = `#${valid}`;
          if (window.location.hash !== targetHash && !options?.skipHistory) {
            window.history.pushState({ modal: valid }, '', targetHash);
          }
        } else {
          sessionStorage.removeItem(STORAGE_MODAL_KEY);
          const rawHash = window.location.hash.replace(/^#/, '');
          if (VALID_MODALS.includes(rawHash as ModalType) && !options?.skipHistory) {
            const cleanUrl = window.location.pathname + window.location.search;
            window.history.replaceState(null, '', cleanUrl);
          }
        }
      } catch {
        // Ignore history/storage errors
      }
    }

    set({
      activeModal: valid,
    });
  },

  setLoading: (loading) =>
    set({
      isLoading: loading,
    }),
}));

// Global listener for browser Back/Forward (popstate) and hash changes
if (typeof window !== 'undefined') {
  const syncModalFromUrl = () => {
    const rawHash = window.location.hash.replace(/^#/, '');
    const currentActive = useUIStore.getState().activeModal;

    if (VALID_MODALS.includes(rawHash as ModalType)) {
      if (currentActive !== rawHash) {
        useUIStore.getState().setActiveModal(rawHash, { skipHistory: true });
      }
    } else if (currentActive !== null) {
      useUIStore.getState().setActiveModal(null, { skipHistory: true });
    }
  };

  window.addEventListener('popstate', syncModalFromUrl);
  window.addEventListener('hashchange', syncModalFromUrl);

  // If initial modal was restored from sessionStorage but URL lacked hash, sync URL hash
  const initial = getInitialModal();
  if (
    initial &&
    window.location.hash !== `#${initial}` &&
    window.location.pathname !== '/dares'
  ) {
    try {
      window.history.replaceState({ modal: initial }, '', `#${initial}`);
    } catch {
      // Ignore in restricted environments
    }
  }
}
