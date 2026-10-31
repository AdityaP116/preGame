export type StorySceneId =
  | 'scene-01'
  | 'scene-02'
  | 'scene-03'
  | 'scene-04'
  | 'scene-05'
  | 'scene-06';

export interface StorySceneConfig {
  id: StorySceneId;
  index: number;
  anchorId: string;
  aliases: string[];
  numberLabel: string;
  title: string;
  subtitle: string;
  startProgress: number;
  endProgress: number;
}

// Total of 15 chunks: Scene 03 (4 chunks), Scene 04 (3 chunks), Scene 05 (4 chunks), Scene 06 (2 chunks)
export const STORY_SCENES: readonly StorySceneConfig[] = [
  {
    id: 'scene-01',
    index: 0,
    anchorId: 'scene-01',
    aliases: ['hero', 'enter'],
    numberLabel: '01',
    title: 'ENTER PREGAME',
    subtitle: 'THE GATEWAY HOOK',
    startProgress: 0 / 15,
    endProgress: 1 / 15,
  },
  {
    id: 'scene-02',
    index: 1,
    anchorId: 'scene-02',
    aliases: ['prize', 'grand-prize'],
    numberLabel: '02',
    title: '₹10,00,000 PRIZE',
    subtitle: 'THE FINANCIAL STAKES',
    startProgress: 1 / 15,
    endProgress: 2 / 15,
  },
  {
    id: 'scene-03',
    index: 2,
    anchorId: 'scene-03',
    aliases: ['manifesto', 'what-is-pregame'],
    numberLabel: '03',
    title: 'WHAT IS PREGAME?',
    subtitle: 'THE MANIFESTO',
    startProgress: 2 / 15,
    endProgress: 6 / 15,
  },
  {
    id: 'scene-04',
    index: 3,
    anchorId: 'scene-04',
    aliases: ['how-it-works', 'mechanics'],
    numberLabel: '04',
    title: 'HOW IT WORKS',
    subtitle: 'THE OPERATIONAL PILLARS',
    startProgress: 6 / 15,
    endProgress: 9 / 15,
  },
  {
    id: 'scene-05',
    index: 4,
    anchorId: 'scene-05',
    aliases: ['dares', 'challenges'],
    numberLabel: '05',
    title: 'DARES / CHALLENGES',
    subtitle: 'THE VISCERAL TENSION',
    startProgress: 9 / 15,
    endProgress: 13 / 15,
  },
  {
    id: 'scene-06',
    index: 5,
    anchorId: 'scene-06',
    aliases: ['apply', 'enter-pregame'],
    numberLabel: '06',
    title: 'ENTER / APPLY',
    subtitle: 'THE CLIMACTIC ACTION',
    startProgress: 13 / 15,
    endProgress: 15 / 15,
  },
] as const;

export const SCENE_COUNT = STORY_SCENES.length;

export const MOBILE_TARGETS = [
  0,                        // 0: Scene 01
  1 / 15 + 0.88 * (1 / 15), // 1: Scene 02
  2 / 15 + 0.31 * (4 / 15), // 2: Scene 03
  6 / 15 + 0.05 * (3 / 15), // 3: Scene 04 INTRO (Step 0)
  6 / 15 + 0.30 * (3 / 15), // 4: Scene 04 CARD 1 (Step 1)
  6 / 15 + 0.58 * (3 / 15), // 5: Scene 04 CARD 2 (Step 2)
  6 / 15 + 0.85 * (3 / 15), // 6: Scene 04 CARD 3 (Step 3)
  9 / 15 + 0.18 * (4 / 15), // 7: Scene 05 (settled reading state)
  13 / 15 + 0.24 * (2 / 15), // 8: Scene 06 (fully established)
] as const;

export const DESKTOP_TARGETS = [
  0.0,                        // 0: Scene 01 (Hero initial state)
  1.88 / 15,                  // 1: Scene 02 (₹10,00,000 Grand Prize settled)
  2.64 / 15,                  // 2: Scene 03 Heading locked at viewport center (p ≈ 0.16)
  3.32 / 15,                  // 3: Scene 03 Heading top anchor + Card 1 settled (p ≈ 0.33)
  3.72 / 15,                  // 4: Scene 03 Card 2 settled (p ≈ 0.43)
  4.12 / 15,                  // 5: Scene 03 Card 3 settled (p ≈ 0.53)
  4.52 / 15,                  // 6: Scene 03 Card 4 settled (p ≈ 0.63)
  4.92 / 15,                  // 7: Scene 03 Card 5 settled (p ≈ 0.73)
  5.32 / 15,                  // 8: Scene 03 Card 6 settled (p ≈ 0.83)
  6.36 / 15,                  // 9: Scene 04 "HOW IT WORKS" Heading settled (p ≈ 0.12)
  6.90 / 15,                  // 10: Scene 04 Card 1 settled + Champagne Bottle ascending (p ≈ 0.30)
  7.62 / 15,                  // 11: Scene 04 Card 2 settled + Champagne Bottle Grand Center Hero (p ≈ 0.54)
  8.46 / 15,                  // 12: Scene 04 Card 3 settled + Champagne Bottle holding rightward (p ≈ 0.82)
  9.64 / 15,                  // 13: Scene 05 Card 1 (Round 01: 100 Dares settled, p ≈ 0.16)
  11.04 / 15,                 // 14: Scene 05 Card 2 (Round 02: Chaos Audition settled, p ≈ 0.51)
  12.32 / 15,                 // 15: Scene 05 Card 3 (Round 03: Finale settled, p ≈ 0.83)
  13.70 / 15,                 // 16: Scene 06 Apply Now / Portal centered & settled (p ≈ 0.35)
] as const;

