import type { PropsWithChildren } from 'react';
import { BrowserRouter } from 'react-router-dom';

import { useExperienceStore } from '../store/useExperienceStore';

export function AppProviders({
  children,
}: PropsWithChildren) {
  const soundEnabled = useExperienceStore(
    (state) => state.soundEnabled,
  );

  return (
    <BrowserRouter>
      <div data-sound-enabled={soundEnabled}>
        {children}
      </div>
    </BrowserRouter>
  );
}