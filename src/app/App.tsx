import { Routes, Route } from 'react-router-dom';

import { SiteShell } from '../components/layout/SiteShell';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { appRoutes } from './routes';

export function App() {
  return (
    <ErrorBoundary>
      <SiteShell>
        <Routes>
          {appRoutes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={route.element}
            />
          ))}
        </Routes>
      </SiteShell>
    </ErrorBoundary>
  );
}