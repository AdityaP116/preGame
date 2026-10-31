import { lazy, Suspense, type ReactNode } from 'react';

import { HomePage } from '../pages/HomePage';

const DaresPage = lazy(() => import('../pages/DaresPage').then((m) => ({ default: m.DaresPage })));

export interface AppRoute {
  path: string;
  element: ReactNode;
}

export const appRoutes: AppRoute[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/dares',
    element: (
      <Suspense fallback={null}>
        <DaresPage />
      </Suspense>
    ),
  },
];