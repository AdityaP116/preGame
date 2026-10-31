import { create } from 'zustand';

export type DareCategory =
  | 'CHAOTIC'
  | 'EXTREMELY WILD'
  | 'FLIRTY'
  | 'SOCIAL';

export type ChaosLevel =
  | 'CALM'
  | 'UNSTABLE'
  | 'CHAOTIC'
  | 'WILD'
  | 'ABSOLUTE CHAOS';

interface GameState {
  chaosLevel: ChaosLevel;
  selectedDareId: string | null;
  dareCategory: DareCategory | null;
  diceRolling: boolean;
  diceResult: number | null;
  prizeProgress: number;

  setChaosLevel: (level: ChaosLevel) => void;
  setSelectedDare: (id: string | null) => void;
  setDareCategory: (category: DareCategory | null) => void;
  setDiceRolling: (rolling: boolean) => void;
  setDiceResult: (result: number | null) => void;
  setPrizeProgress: (progress: number) => void;
}

export const useGameStore = create<GameState>(
  (set) => ({
    chaosLevel: 'CALM',
    selectedDareId: null,
    dareCategory: null,
    diceRolling: false,
    diceResult: null,
    prizeProgress: 0,

    setChaosLevel: (level) =>
      set({
        chaosLevel: level,
      }),

    setSelectedDare: (id) =>
      set({
        selectedDareId: id,
      }),

    setDareCategory: (category) =>
      set({
        dareCategory: category,
      }),

    setDiceRolling: (rolling) =>
      set({
        diceRolling: rolling,
      }),

    setDiceResult: (result) =>
      set({
        diceResult: result,
      }),

    setPrizeProgress: (progress) =>
      set({
        prizeProgress: Math.max(0, Math.min(1, progress)),
      }),
  }),
);