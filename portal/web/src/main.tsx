import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { SignedIn, usePortal } from './lib/portal';
import { Desk } from './pages/Desk';
import { Lens } from './pages/Lens';
import { Login } from './pages/Login';
import { Settings } from './pages/Settings';
import { Studio } from './pages/Studio';
import './styles/base.css';
import '../../boards/studio/card.css';
import '../../boards/studio/states.css';
import './styles/frame.css';
import './styles/portal.css';
import './styles/desk.css';
import './styles/studio.css';
import './styles/atlas.css';

// The Atlas portal: the Lens, the Desk and the Studio behind one login, in one look, under one bar.

function Home() {
  const { portal } = usePortal();
  return <Navigate to={portal.me.desk ? '/desk' : '/studio'} replace />;
}

function Inside() {
  return (
    <SignedIn>
      <Outlet />
    </SignedIn>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Inside />}>
          <Route path="/" element={<Home />} />
          <Route path="/lens" element={<Lens />} />
          <Route path="/desk/*" element={<Desk />} />
          <Route path="/studio/*" element={<Studio />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
