import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { DeskBackdrop } from '../shell/DeskBackdrop';
import { Diamond } from '../shell/icons';

type Person = { id: string; name: string; role: 'ceo' | 'agent'; title: string | null };
type Status = { open: boolean; key_set: boolean; people: Person[] };

// The first set-up: the owner sets the passwords himself, once. It needs the set-up key he typed
// into the host's secrets, and it closes for good when the CEO has a password.
export function Setup() {
  const nav = useNavigate();
  const [status, setStatus] = useState<Status | null>(null);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);
  const [key, setKey] = useState('');
  const [pw, setPw] = useState<Record<string, string>>({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ message: string; person?: string } | null>(null);

  useEffect(() => {
    document.title = 'Set the passwords · Atlas';
    api<Status>('/setup')
      .then(setStatus)
      .catch((e) => setLoadProblem(e instanceof Error ? e.message : 'Something went wrong.'));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await api('/setup', { body: { key, passwords: pw } });
      nav('/login?ready=1', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) setProblem({ message: err.message });
      else setProblem({ message: 'Something went wrong.' });
    } finally {
      setBusy(false);
    }
  }

  let body;
  if (loadProblem) body = <div className="msg bad" role="alert">{loadProblem}</div>;
  else if (!status) body = <p role="status">Checking…</p>;
  else if (!status.open)
    body = (
      <>
        <div>
          <h1>The set-up is done</h1>
          <p style={{ marginTop: 6 }}>Passwords are changed inside the portal now, under Settings.</p>
        </div>
        <Link className="go" to="/login">
          Sign in
        </Link>
      </>
    );
  else {
    const ceo = status.people.find((p) => p.role === 'ceo');
    body = (
      <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
        <div>
          <h1>Set the passwords</h1>
          <p style={{ marginTop: 6 }}>
            Once, by you. Nobody else sees them, and they are stored scrambled. {ceo?.name ?? 'The CEO'} needs one now; an agent without
            one can’t sign in until you set it here or later in Settings.
          </p>
        </div>
        {!status.key_set && (
          <div className="msg note" role="alert">
            The secret <b>SETUP_KEY</b> is not set on the host yet. Add it there with any phrase you choose, republish, then come back.
          </div>
        )}
        <label className="fld">
          Set-up key (the phrase you saved as SETUP_KEY)
          <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} required />
        </label>
        <div className="rows">
          {status.people.map((p) => (
            <div className="row" key={p.id}>
              <div className="who">
                <b>{p.name}</b>
                <span>
                  {p.title ?? p.role} · signs in as “{p.id}”
                </span>
              </div>
              <label className="fld">
                <span className="vh">Password for {p.name}</span>
                <input
                  type={show ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder={p.role === 'ceo' ? 'At least 8 characters' : 'Leave empty to set later'}
                  value={pw[p.id] ?? ''}
                  onChange={(e) => setPw((v) => ({ ...v, [p.id]: e.target.value }))}
                />
              </label>
            </div>
          ))}
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13.5, color: 'var(--ink-2)' }}>
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show what I type
        </label>
        {problem && (
          <div className="msg bad" role="alert">
            {problem.message}
          </div>
        )}
        <button className="go" type="submit" disabled={busy || !key || !status.key_set || !(ceo && (pw[ceo.id] ?? '').length >= 8)}>
          {busy ? 'Saving…' : 'Save the passwords'}
        </button>
      </form>
    );
  }

  return (
    <div className="desk-ui">
      <DeskBackdrop />
      <main className="gate">
        <div className="gate-card wide al-glass al-glass-strong">
          <div className="gate-brand">
            <Diamond size={17} />
            ATLAS
          </div>
          {body}
        </div>
      </main>
    </div>
  );
}
