import { type RefObject } from 'react';
import { useExperienceStore } from '../store/useExperienceStore';

export function useScrollProgress(ref: RefObject<HTMLElement | null>) {
  return useExperienceStore((state) => state.scrollProgress);
}