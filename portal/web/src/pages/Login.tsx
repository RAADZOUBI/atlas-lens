import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError, type Me } from '../lib/api';
import { DeskBackdrop } from '../shell/DeskBackdrop';
import { Diamond } from '../shell/icons';

// One login for the Lens, the Desk and the Studio.
export function Login() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);

  useEffect(() => {
    document.title = 'Sign in · Atlas';
    api<{ open: boolean }>('/setup')
      .then((s) => setSetupOpen(s.open))
      .catch(() => {});
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const r = await api<{ me: Me }>('/auth/login', { body: { id, password } });
      const next = params.get('next');
      const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
      nav(safe ?? (r.me.desk ? '/desk' : '/studio'), { replace: true });
    } catch (err) {
      setProblem(err instanceof ApiError ? err.message : 'Something went wrong.');
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="desk-ui">
      <DeskBackdrop />
      <main className="gate">
        <form className="gate-card al-glass al-glass-strong" onSubmit={submit} noValidate>
          <div className="gate-brand">
            <Diamond size={17} />
            ATLAS
          </div>
          <div>
            <h1>Sign in</h1>
            <p style={{ marginTop: 6 }}>One login for the Lens, the Desk and the Studio.</p>
          </div>
          {params.get('ready') && !problem && <div className="msg good">The passwords are set. Sign in with yours.</div>}
          {setupOpen && (
            <div className="msg note">
              No passwords are set yet. <Link to="/setup">Set them now</Link>
            </div>
          )}
          <label className="fld">
            Name
            <input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={id} onChange={(e) => setId(e.target.value)} required autoFocus />
          </label>
          <label className="fld">
            Password
            <input name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {problem && (
            <div className="msg bad" role="alert">
              {problem}
            </div>
          )}
          <button className="go" type="submit" disabled={busy || !id || !password}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <span className="foot-note">Demo agency · sample data</span>
        </form>
      </main>
    </div>
  );
}
