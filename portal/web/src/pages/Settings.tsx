import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError, day } from '../lib/api';
import { usePortal } from '../lib/portal';
import { DeskBackdrop } from '../shell/DeskBackdrop';
import { Diamond } from '../shell/icons';
import { Moods } from '../shell/Moods';
import { PersonMenu } from '../shell/PersonMenu';

// Settings for the base: your own PIN; and for the CEO the logins, the demo and what is
// running. Brand kit, rules and the rest of the agency's choices come with the Studio (section 20).

type Person = { id: string; name: string; role: 'ceo' | 'agent'; title: string | null; pin_changed_at?: string | null };
type Status = {
  database: { ok: boolean; version: string; answered_in_ms: number; migrations: { name: string; applied_at: string }[] };
  counts: { people: number; pins_changed: number; buyers: number; listings: number; deals: number; pieces: number; events: number };
  demo: { demo_day: string; seeded_at: string; resets: number; seed_version: number } | null;
  engine: {
    ok: boolean;
    engine: string | null;
    data_as_of: string | null;
    rents_as_of: string | null;
    published: string | null;
    problem: string | null;
    files: { file: string; ok: boolean; problem: string | null }[];
  };
  secrets: { mapbox_token: boolean; session_secret_from_host: boolean };
  version: string;
  node: string;
};

// A PIN is typed on the number pad of a phone, and a browser is not asked to remember it.
const PIN_INPUT = { type: 'password', inputMode: 'numeric', autoComplete: 'off', maxLength: 4 } as const;
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 4);

function message(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Something went wrong.';
}

function OwnPin() {
  const [current, setCurrent] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      await api('/me/pin', { body: { current, pin } });
      setCurrent('');
      setPin('');
      setNote({ ok: true, text: 'Your PIN is changed. Other devices are signed out.' });
    } catch (err) {
      setNote({ ok: false, text: message(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="set-card" onSubmit={submit} noValidate aria-label="Your PIN">
      <h2>Your PIN</h2>
      <div className="set-inline">
        <label className="fld">
          Current PIN
          <input {...PIN_INPUT} value={current} onChange={(e) => setCurrent(digits(e.target.value))} />
        </label>
        <label className="fld">
          New PIN (four digits)
          <input {...PIN_INPUT} value={pin} onChange={(e) => setPin(digits(e.target.value))} />
        </label>
      </div>
      {note && (
        <div className={note.ok ? 'msg good' : 'msg bad'} role={note.ok ? 'status' : 'alert'}>
          {note.text}
        </div>
      )}
      <div>
        <button className="go small" type="submit" disabled={busy || current.length !== 4 || pin.length !== 4}>
          {busy ? 'Saving…' : 'Change my PIN'}
        </button>
      </div>
    </form>
  );
}

function Logins({ meId }: { meId: string }) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(() => {
    api<{ people: Person[] }>('/people')
      .then((r) => {
        setPeople(r.people);
        setProblem(null);
      })
      .catch((e) => setProblem(message(e)));
  }, []);
  useEffect(load, [load]);

  async function save(p: Person) {
    setBusy(true);
    setNote(null);
    try {
      await api(`/people/${encodeURIComponent(p.id)}/pin`, { body: { pin } });
      setNote({ ok: true, text: `${p.name}’s PIN is set. ${p.id === meId ? 'Your other devices are' : `${p.name} is`} signed out everywhere.` });
      setEditing(null);
      setPin('');
      load();
    } catch (err) {
      setNote({ ok: false, text: message(err) });
    } finally {
      setBusy(false);
    }
  }

  async function signOut(p: Person) {
    setBusy(true);
    setNote(null);
    try {
      await api(`/people/${encodeURIComponent(p.id)}/signout`, { body: {} });
      setNote({ ok: true, text: `${p.name} is signed out everywhere.` });
    } catch (err) {
      setNote({ ok: false, text: message(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="set-card" aria-label="Logins">
      <h2>Logins</h2>
      <p>One PIN for each person. Only you can change someone else’s, and nobody can read one back. The starting PIN is public: change it before anything real goes in.</p>
      {problem && (
        <div className="msg bad" role="alert">
          {problem}{' '}
          <button className="go quiet small" type="button" onClick={load}>
            Try again
          </button>
        </div>
      )}
      {!people && !problem && <p role="status">Loading the logins…</p>}
      {people?.map((p) => (
        <div className="set-row" key={p.id}>
          <div className="who">
            <b>{p.name}</b>
            <span>
              {p.title ?? p.role}
            </span>
          </div>
          <div className="state">{p.pin_changed_at ? `PIN changed ${day(p.pin_changed_at)}` : 'Starting PIN'}</div>
          <div className="acts">
            <button
              className="go quiet small"
              type="button"
              onClick={() => {
                setEditing(editing === p.id ? null : p.id);
                setPin('');
                setNote(null);
              }}
            >
              New PIN
            </button>
            {p.id !== meId && (
              <button className="go quiet small" type="button" disabled={busy} onClick={() => void signOut(p)}>
                Sign out everywhere
              </button>
            )}
          </div>
          {editing === p.id && (
            <form
              className="set-inline"
              onSubmit={(e) => {
                e.preventDefault();
                void save(p);
              }}
            >
              <label className="fld">
                <span className="vh">New PIN for {p.name}</span>
                <input {...PIN_INPUT} placeholder="Four digits" value={pin} onChange={(e) => setPin(digits(e.target.value))} autoFocus />
              </label>
              <button className="go small" type="submit" disabled={busy || pin.length !== 4}>
                {busy ? 'Saving…' : 'Save'}
              </button>
            </form>
          )}
        </div>
      ))}
      {note && (
        <div className={note.ok ? 'msg good' : 'msg bad'} role={note.ok ? 'status' : 'alert'}>
          {note.text}
        </div>
      )}
    </section>
  );
}

function Demo({ onReset }: { onReset: () => Promise<void> }) {
  const { portal } = usePortal();
  const [step, setStep] = useState<'rest' | 'ask' | 'busy'>('rest');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function reset() {
    setStep('busy');
    setNote(null);
    try {
      await api('/demo/reset', { body: { confirm: 'reset' } });
      await onReset();
      setNote({ ok: true, text: 'The demo is back at its start. Logins were kept.' });
    } catch (err) {
      setNote({ ok: false, text: message(err) });
    } finally {
      setStep('rest');
    }
  }

  return (
    <section className="set-card" aria-label="The demo">
      <h2>The demo</h2>
      <p>
        The demo agency starts on one day with its story in place. Everything done after that is saved with its real time. “Reset the demo”
        brings the start back: buyers, deals, listings and every piece made since. Logins are kept.
      </p>
      <dl className="kv">
        <dt>The demo day</dt>
        <dd>{portal.demo ? day(portal.demo.demo_day, true) : '—'}</dd>
        <dt>Put in place</dt>
        <dd>
          {portal.demo ? day(portal.demo.seeded_at, true) : '—'}
          {portal.demo && portal.demo.resets > 0 ? ` · reset ${portal.demo.resets}×` : ''}
        </dd>
      </dl>
      {note && (
        <div className={note.ok ? 'msg good' : 'msg bad'} role={note.ok ? 'status' : 'alert'}>
          {note.text}
        </div>
      )}
      {step === 'rest' && (
        <div>
          <button className="go quiet small" type="button" onClick={() => setStep('ask')}>
            Reset the demo
          </button>
        </div>
      )}
      {step !== 'rest' && (
        <div className="msg bad" role="alertdialog" aria-label="Reset the demo?">
          Everything done since the start is removed, for everyone. This can’t be undone.
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button className="go danger small" type="button" disabled={step === 'busy'} onClick={() => void reset()}>
              {step === 'busy' ? 'Resetting…' : 'Yes, reset the demo'}
            </button>
            <button className="go quiet small" type="button" disabled={step === 'busy'} onClick={() => setStep('rest')}>
              Keep it
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Running({ tick }: { tick: number }) {
  const [s, setS] = useState<Status | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const load = useCallback(() => {
    setProblem(null);
    api<Status>('/status')
      .then(setS)
      .catch((e) => setProblem(message(e)));
  }, []);
  useEffect(load, [load, tick]);

  const yes = (ok: boolean, a: string, b: string) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span className={ok ? 'dotok' : 'dotno'} aria-hidden="true" />
      {ok ? a : b}
    </span>
  );

  return (
    <section className="set-card" aria-label="What is running">
      <h2>What is running</h2>
      {problem && (
        <div className="msg bad" role="alert">
          {problem}{' '}
          <button className="go quiet small" type="button" onClick={load}>
            Try again
          </button>
        </div>
      )}
      {!s && !problem && <p role="status">Checking…</p>}
      {s && (
        <>
          <dl className="kv">
            <dt>The database</dt>
            <dd>{yes(s.database.ok, `Answering · PostgreSQL ${s.database.version.split(' ')[0]}`, 'Not answering')}</dd>
            <dt>In it</dt>
            <dd>
              {s.counts.buyers} buyers · {s.counts.deals} deals · {s.counts.listings} listings · {s.counts.pieces} pieces · {s.counts.events}{' '}
              events
            </dd>
            <dt>Logins</dt>
            <dd>{yes(
                s.counts.pins_changed === s.counts.people,
                `All ${s.counts.people} have a PIN of their own`,
                `${s.counts.people - s.counts.pins_changed} of ${s.counts.people} still use the starting PIN`,
              )}</dd>
            <dt>The engine</dt>
            <dd>
              {yes(
                s.engine.ok,
                `${s.engine.engine} · data to ${day(s.engine.data_as_of)} · ${s.engine.files.length} files match the manifest`,
                s.engine.problem ?? `${s.engine.files.filter((f) => !f.ok).length} of ${s.engine.files.length} files do not match the manifest`,
              )}
            </dd>
            <dt>The map’s token</dt>
            <dd>{yes(s.secrets.mapbox_token, 'In the host’s secrets', 'Not set: the Lens runs without its live map')}</dd>
            <dt>Version</dt>
            <dd>
              {s.version} · Node {s.node.replace(/^v/, '')}
            </dd>
          </dl>
          <div className="files" aria-label="The engine’s files">
            {s.engine.files.map((f) => (
              <span key={f.file} title={f.problem ?? 'Matches the manifest'}>
                <span className={f.ok ? 'dotok' : 'dotno'} aria-hidden="true" />
                <i>{f.file}</i>
              </span>
            ))}
          </div>
          <p className="foot-note">The portal reads the engine’s published files and never calculates a score. Secrets are never shown: only whether each one is there.</p>
        </>
      )}
    </section>
  );
}

export function Settings() {
  const { portal, reload } = usePortal();
  const [tick, setTick] = useState(0);
  const ceo = portal.me.role === 'ceo';

  useEffect(() => {
    document.title = 'Settings · Atlas';
  }, []);

  return (
    <div className="set-ui desk-ui">
      <DeskBackdrop />
      <div className="set-wrap">
        <header className="set-top al-glass">
          <Link className="desk-brand" to="/" style={{ width: 'auto' }} aria-label="Atlas">
            <Diamond />
            <span>ATLAS</span>
          </Link>
          <span className="sp" />
          <Moods wrapClass="desk-moods" />
          <PersonMenu />
        </header>
        <h1>Settings</h1>
        <OwnPin />
        {ceo && <Logins meId={portal.me.id} />}
        {ceo && (
          <Demo
            onReset={async () => {
              await reload();
              setTick((t) => t + 1);
            }}
          />
        )}
        {ceo && <Running tick={tick} />}
      </div>
    </div>
  );
}
