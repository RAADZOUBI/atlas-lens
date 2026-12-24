import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, ApiError, type Portal } from './api';

type State = { status: 'loading' } | { status: 'ready'; portal: Portal } | { status: 'out' } | { status: 'problem'; message: string };

const Ctx = createContext<{ portal: Portal; reload: () => Promise<void>; signOut: () => Promise<void> } | null>(null);

export function usePortal() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePortal is used outside the signed-in part');
  return v;
}

// Everything inside needs a signed-in person. Who that is comes from the server, never from the page.
export function SignedIn({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const loc = useLocation();

  const load = useCallback(async () => {
    try {
      const portal = await api<Portal>('/portal');
      setState({ status: 'ready', portal });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState({ status: 'out' });
      else setState({ status: 'problem', message: e instanceof Error ? e.message : 'Something went wrong.' });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const signOut = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST', body: {} });
    } finally {
      window.location.assign('/login');
    }
  }, []);

  if (state.status === 'loading') return <div className="center" role="status">Opening Atlas…</div>;
  if (state.status === 'out') {
    const next = loc.pathname + loc.search;
    return <Navigate to={next && next !== '/' ? `/login?next=${encodeURIComponent(next)}` : '/login'} replace />;
  }
  if (state.status === 'problem')
    return (
      <div className="center" role="alert">
        <div>
          <b>Atlas didn’t open</b>
          {state.message}
          <div style={{ marginTop: 16 }}>
            <button className="go quiet" type="button" onClick={() => { setState({ status: 'loading' }); void load(); }}>
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  return <Ctx.Provider value={{ portal: state.portal, reload: load, signOut }}>{children}</Ctx.Provider>;
}
