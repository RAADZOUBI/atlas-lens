import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError, type Me } from '../lib/api';
import { DeskBackdrop } from '../shell/DeskBackdrop';
import { Diamond } from '../shell/icons';

type Person = { id: string; name: string; role: 'ceo' | 'agent'; title: string | null };
type SignIn = { agency: { name: string; demo: boolean } | null; people: Person[] };

const LAST = 'atlas.who';
function lastWho(): string | null {
  try {
    return window.localStorage.getItem(LAST);
  } catch {
    return null;
  }
}

// One login for the Lens, the Desk and the Studio: pick your name, type your PIN.
export function Login() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [data, setData] = useState<SignIn | null>(null);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setLoadProblem(null);
    api<SignIn>('/signin')
      .then((d) => {
        setData(d);
        const last = lastWho();
        setWho((d.people.find((p) => p.id === last) ?? d.people[0])?.id ?? null);
      })
      .catch((e) => setLoadProblem(e instanceof Error ? e.message : 'Something went wrong.'));
  }, []);
  useEffect(() => {
    document.title = 'Sign in · Atlas';
    load();
  }, [load]);

  async function signIn(id: string, code: string) {
    setBusy(true);
    setProblem(null);
    try {
      const r = await api<{ me: Me }>('/auth/login', { body: { id, pin: code } });
      try {
        window.localStorage.setItem(LAST, id);
      } catch {
        /* a browser that keeps nothing: the name is picked again next time */
      }
      const next = params.get('next');
      const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
      nav(safe ?? (r.me.desk ? '/desk' : '/studio'), { replace: true });
    } catch (err) {
      setProblem(err instanceof ApiError ? err.message : 'Something went wrong.');
      setPin('');
      setBusy(false);
      window.setTimeout(() => box.current?.focus(), 0);
    }
  }

  // The fourth digit signs in; the button is there for whoever prefers it.
  function type(v: string) {
    const code = v.replace(/\D/g, '').slice(0, 4);
    setPin(code);
    if (code.length === 4 && who && !busy) void signIn(who, code);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (who && pin.length === 4 && !busy) void signIn(who, pin);
  }

  const person = data?.people.find((p) => p.id === who) ?? null;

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
            <h1>Who is signing in?</h1>
            <p style={{ marginTop: 6 }}>One login for the Lens, the Desk and the Studio.</p>
          </div>
          {loadProblem && (
            <div className="msg bad" role="alert">
              {loadProblem}{' '}
              <button className="go quiet small" type="button" onClick={load}>
                Try again
              </button>
            </div>
          )}
          {!data && !loadProblem && <p role="status">Opening Atlas…</p>}
          {data && (
            <>
              <div className="who-list" role="group" aria-label="Your name">
                {data.people.map((p) => (
                  <button
                    className="who-btn"
                    type="button"
                    key={p.id}
                    aria-pressed={p.id === who}
                    disabled={busy}
                    onClick={() => {
                      setWho(p.id);
                      setPin('');
                      setProblem(null);
                      box.current?.focus();
                    }}
                  >
                    <i aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</i>
                    <span>
                      <b>{p.name}</b>
                      <small>{p.title ?? (p.role === 'ceo' ? 'CEO' : 'Agent')}</small>
                    </span>
                  </button>
                ))}
              </div>
              <label className="fld">
                PIN for {person?.name ?? '—'}
                <input
                  ref={box}
                  className="pin"
                  name="pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => type(e.target.value)}
                  aria-invalid={problem ? true : undefined}
                  readOnly={busy}
                  autoFocus
                />
              </label>
              {problem && (
                <div className="msg bad" role="alert">
                  {problem}
                </div>
              )}
              <button className="go" type="submit" disabled={busy || !who || pin.length !== 4}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
              {data.agency?.demo && <span className="foot-note">{data.agency.name} · sample data</span>}
            </>
          )}
        </form>
      </main>
    </div>
  );
}
