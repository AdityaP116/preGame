export type HeroInteractionMode =
  | 'idle'
  | 'enter'
  | 'interact'
  | 'explore';

export interface HeroObjectState {
  hovered: boolean;
  active: boolean;
}

export interface HeroPointer {
  x: number;
  y: number;
}