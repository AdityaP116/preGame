import { create } from 'zustand';

interface AuthSession {
  accessToken: string;
  userId: string;
}

interface AuthState {
  session: AuthSession | null;
  loading: boolean;

  setSession: (session: AuthSession | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  loading: false,

  setSession: (session) =>
    set({
      session,
    }),

  setLoading: (loading) =>
    set({
      loading,
    }),
}));