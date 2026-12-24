import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { copyText, refresh, say, useStudio, type Shelf } from '../lib/store';
import { Board } from './Board';
import { Seal } from './Frame';

// The small windows the Desk's and the Studio's buttons open.

export type Ask = { id: string; arg?: unknown } | null;

export function Dlg({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog className="dlg" ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} style={wide ? { width: `min(${wide}px, calc(100vw - 24px))` } : undefined} aria-label={title}>
      <div className="dlg-in">
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

export function BuildingPick({ value, onPick, ours }: { value: Shelf | null; onPick: (b: Shelf | null) => void; ours?: boolean }) {
  const { data } = useStudio();
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const hits = useMemo(() => (s ? (data?.buildings ?? []).filter((b) => b.name.toLowerCase().includes(s) && (!ours || data?.listings.some((l) => l.building_key === b.key))).slice(0, 7) : []), [s, data, ours]);
  if (value)
    return (
      <div className="fld">
        Building
        <span className="picked">
          <span>
            <b>{value.name}</b> · {value.area}
          </span>
          <button className="btn sm" type="button" onClick={() => onPick(null)}>
            Change
          </button>
        </span>
      </div>
    );
  return (
    <label className="fld">
      Building
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a part of its name" autoFocus />
      {s && (
        <span className="hits">
          {hits.map((b) => (
            <button key={b.key} type="button" onClick={() => onPick(b)}>
              <span>
                {b.name}
                <small>{b.area}</small>
              </span>
              <Seal r={b.rating} />
            </button>
          ))}
          {!hits.length && <small>No building of the 408 has that name.</small>}
        </span>
      )}
    </label>
  );
}

function useAgents() {
  const [a, set] = useState<{ id: string; name: string; role: string }[]>([]);
  useEffect(() => {
    api<{ people: { id: string; name: string; role: string }[] }>('/people').then((r) => set(r.people.filter((p) => p.role === 'agent')), () => {});
  }, []);
  return a;
}
function useSend() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    try {
      await f();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'It was not saved.');
      setBusy(false);
    }
  };
  return { busy, problem, run };
}
const Foot = ({ busy, problem, label }: { busy: boolean; problem: string | null; label: string }) => (
  <>
    {problem && (
      <div className="msg bad" role="alert">
        {problem}
      </div>
    )}
    <div className="acts">
      <button className="btn pri" type="submit" disabled={busy}>
        {busy ? 'Saving…' : label}
      </button>
    </div>
  </>
);

function DealForm({ close }: { close: () => void }) {
  const { data } = useStudio();
  const agents = useAgents();
  const nav = useNavigate();
  const [b, setB] = useState<Shelf | null>(null);
  const s = useSend();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void s.run(async () => {
      const r = await api<{ id: string }>('/desk/deals', { body: { building_key: b?.key, buyer_id: f.get('buyer') || null, client_name: f.get('client'), agent_id: f.get('agent'), unit: f.get('unit'), price_aed: Number(String(f.get('price')).replace(/[^\d.]/g, '')), stage: f.get('stage'), next_step: f.get('next') } });
      refresh();
      close();
      say('The deal is saved.');
      nav('/desk/deals/' + r.id);
    });
  };
  const [buyer, setBuyer] = useState('');
  return (
    <Dlg title="New deal" onClose={close}>
      <form className="dlg-form" onSubmit={submit}>
        <label className="fld">
          Buyer
          <select name="buyer" value={buyer} onChange={(e) => setBuyer(e.target.value)}>
            <option value="">Someone new</option>
            {data?.buyers.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        {!buyer && (
          <div className="fld2">
            <label className="fld">
              Name
              <input name="client" placeholder="First name and initial" />
            </label>
            <label className="fld">
              Agent
              <select name="agent">
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        <BuildingPick value={b} onPick={setB} />
        <div className="fld2">
          <label className="fld">
            Home
            <input name="unit" placeholder="2 bed, 1,200 ft²" />
          </label>
          <label className="fld">
            Price, AED
            <input name="price" inputMode="numeric" placeholder="2,750,000" />
          </label>
        </div>
        <div className="fld2">
          <label className="fld">
            Stage
            <select name="stage">
              {[['enquiry', 'Enquiry'], ['viewing', 'Viewing'], ['offer', 'Offer'], ['reservation', 'Reservation'], ['spa', 'SPA signed']].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="fld">
            Next step
            <input name="next" placeholder="First call" />
          </label>
        </div>
        <Foot {...s} label="Save the deal" />
      </form>
    </Dlg>
  );
}
function ListingForm({ close }: { close: () => void }) {
  const agents = useAgents();
  const nav = useNavigate();
  const [b, setB] = useState<Shelf | null>(null);
  const s = useSend();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = (k: string) => Number(String(f.get(k)).replace(/[^\d.]/g, ''));
    void s.run(async () => {
      await api('/desk/listings', { body: { building_key: b?.key, unit_type: f.get('type'), size_ft2: n('size'), asking_aed: n('price'), agent_id: f.get('agent') } });
      refresh();
      close();
      say('The listing is saved. The Studio can make its pieces now.', { label: 'Open it', href: '/studio/building/' + b?.key });
      nav('/desk/buildings?ours=1');
    });
  };
  return (
    <Dlg title="Add a listing" onClose={close}>
      <form className="dlg-form" onSubmit={submit}>
        <BuildingPick value={b} onPick={setB} />
        <div className="fld2">
          <label className="fld">
            Home
            <select name="type">
              {['Studio', '1 bed', '2 bed', '3 bed', '4 bed', 'Office'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="fld">
            Size, ft²
            <input name="size" inputMode="numeric" placeholder="1,210" />
          </label>
        </div>
        <div className="fld2">
          <label className="fld">
            Asking price, AED
            <input name="price" inputMode="numeric" placeholder="2,750,000" />
          </label>
          <label className="fld">
            Agent
            <select name="agent">
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Foot {...s} label="Save the listing" />
      </form>
    </Dlg>
  );
}
function TaskForm({ close, title, first }: { close: () => void; title: string; first?: string }) {
  const agents = useAgents();
  const s = useSend();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void s.run(async () => {
      await api('/desk/tasks', { body: { title: f.get('title'), owner_id: f.get('owner'), due: f.get('due') } });
      close();
      say('The task is saved.', { label: 'See it', href: '/desk/calendar?tasks=' + Date.now() });
    });
  };
  return (
    <Dlg title={title} onClose={close}>
      <form className="dlg-form" onSubmit={submit}>
        <label className="fld">
          What has to be done
          <input name="title" defaultValue={first} autoFocus />
        </label>
        <div className="fld2">
          <label className="fld">
            Who does it
            <select name="owner">
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="fld">
            By
            <input name="due" type="date" defaultValue="2026-12-20" />
          </label>
        </div>
        <Foot {...s} label="Save the task" />
      </form>
    </Dlg>
  );
}
function BuyerForm({ close }: { close: () => void }) {
  const nav = useNavigate();
  const s = useSend();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void s.run(async () => {
      const r = await api<{ id: string }>('/studio/buyers', { body: { name: f.get('name'), max_aed: Number(String(f.get('max')).replace(/[^\d.]/g, '')), beds: f.get('beds'), areas: f.getAll('area'), purpose: f.get('purpose'), when: f.get('when') } });
      refresh();
      close();
      say('The buyer is saved.');
      nav('/desk/buyers/' + r.id);
    });
  };
  return (
    <Dlg title="A new buyer" onClose={close}>
      <form className="dlg-form" onSubmit={submit}>
        <label className="fld">
          Name
          <input name="name" autoFocus />
        </label>
        <div className="fld2">
          <label className="fld">
            Budget, up to, in AED
            <input name="max" inputMode="numeric" />
          </label>
          <label className="fld">
            Beds
            <select name="beds">
              {['Studio', '1 bed', '2 bed', '3 bed'].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>
        <fieldset className="chk">
          <legend>Area</legend>
          {['Creek Island', 'Business Bay', 'JVC'].map((a) => (
            <label key={a}>
              <input type="checkbox" name="area" value={a} /> {a}
            </label>
          ))}
        </fieldset>
        <div className="fld2">
          <label className="fld">
            To live in, or to invest
            <select name="purpose">
              <option>Live in</option>
              <option>Invest</option>
              <option>Both</option>
            </select>
          </label>
          <label className="fld">
            When
            <select name="when">
              {['Now', 'In 3 months', 'This year', 'Not sure'].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>
        <Foot {...s} label="Save the buyer" />
      </form>
    </Dlg>
  );
}
function Message({ close, arg }: { close: () => void; arg: { to: string; text: string; file?: { label: string; run: () => void } } }) {
  const [t, setT] = useState(arg.text);
  return (
    <Dlg title={'To ' + arg.to} onClose={close}>
      <label className="fld">
        The message
        <textarea rows={8} value={t} onChange={(e) => setT(e.target.value)} autoFocus />
      </label>
      <p style={{ fontSize: 13.5 }}>It opens in your own WhatsApp, ready to send. Atlas sends nothing by itself.</p>
      <div className="acts">
        <a className="btn pri" href={'https://wa.me/?text=' + encodeURIComponent(t)} target="_blank" rel="noopener noreferrer" onClick={() => close()}>
          Open in WhatsApp
        </a>
        <button className="btn" type="button" onClick={async () => say((await copyText(t)) ? 'The message is copied.' : 'The browser did not let me copy.')}>
          Copy
        </button>
        {arg.file && (
          <button className="btn" type="button" onClick={arg.file.run}>
            {arg.file.label}
          </button>
        )}
      </div>
    </Dlg>
  );
}
function Note({ close, about }: { close: () => void; about: string }) {
  const s = useSend();
  return (
    <Dlg title="Write it down" onClose={close}>
      <form
        className="dlg-form"
        onSubmit={(e) => {
          e.preventDefault();
          const t = String(new FormData(e.currentTarget).get('t')).trim();
          if (!t) return;
          void s.run(async () => {
            await api('/acts', { body: { screen: 'desk/acts', key: 'note:' + Date.now(), value: t, label: (about ? about + ': ' : '') + t.slice(0, 150) } });
            close();
            say('Saved in the Desk’s log.', { label: 'See the log', href: '/desk/alerts' });
          });
        }}
      >
        <label className="fld">
          {about || 'Note'}
          <textarea name="t" rows={5} autoFocus />
        </label>
        <Foot {...s} label="Save" />
      </form>
    </Dlg>
  );
}
function OneLine({ close, title, label, hint, save, first }: { close: () => void; title: string; label: string; hint: string; first?: string; save: (v: string) => Promise<void> }) {
  const s = useSend();
  return (
    <Dlg title={title} onClose={close}>
      <form
        className="dlg-form"
        onSubmit={(e) => {
          e.preventDefault();
          const v = String(new FormData(e.currentTarget).get('v')).trim();
          if (v) void s.run(async () => { await save(v); close(); });
        }}
      >
        <p>{hint}</p>
        <label className="fld">
          {label}
          <input name="v" defaultValue={first} autoFocus />
        </label>
        <Foot {...s} label="Save" />
      </form>
    </Dlg>
  );
}
function Log({ close }: { close: () => void }) {
  return (
    <Dlg title="Layla H., all 14 touches" onClose={close}>
      <ul className="plain">
        {[
          ['Today 16:30', 'Viewing at The Cove II Building 10'],
          ['17 Dec', 'Call, 18 minutes: asked twice whether prices will fall'],
          ['12 Dec', 'Shortlist of 3 sent on WhatsApp, opened twice'],
          ['9 Dec', 'First meeting: family, school, a home for five years or more'],
          ['3 Dec', 'Holmes Cold Read: five questions before the first call'],
          ['2 Dec', 'Enquiry from Property Finder: “A 2 bed on the water, near a park.”'],
        ].map(([d, t]) => (
          <li key={d}>
            <span>{d}</span>
            {t}
          </li>
        ))}
      </ul>
      <p style={{ fontSize: 13.5 }}>The demo’s story names these six. The other eight are messages it does not spell out.</p>
    </Dlg>
  );
}
function Say({ close, title, children }: { close: () => void; title: string; children: ReactNode }) {
  return (
    <Dlg title={title} onClose={close}>
      {children}
    </Dlg>
  );
}

export function Dialogs({ ask, close }: { ask: Ask; close: () => void }) {
  const nav = useNavigate();
  if (!ask) return null;
  const arg = ask.arg;
  const about = typeof arg === 'string' ? arg : '';
  switch (ask.id) {
    case 'deal':
      return <DealForm close={close} />;
    case 'listing':
      return <ListingForm close={close} />;
    case 'buyer':
      return <BuyerForm close={close} />;
    case 'task':
      return <TaskForm close={close} title="Add a task" />;
    case 'assign':
      return <TaskForm close={close} title="Give it to someone" first={about} />;
    case 'note':
      return <Note close={close} about={about} />;
    case 'message':
      return <Message close={close} arg={arg as { to: string; text: string }} />;
    case 'letter':
      return (
        <Message
          close={close}
          arg={{ to: 'Omar K., for the owner', text: 'Dear owner,\n\nOur buyer viewed your 2 bed in The Cove II Building 10 and would like to make an offer of AED 2,720,000, subject to contract.\n\nIn the last 12 months, 51 two-bed homes sold in the building. The engine puts the fair price of yours at AED 2.78M.\n\nThe buyer can sign Form F with a 10% deposit this week.\n\nWould you like to answer, or shall we meet?' }}
        />
      );
    case 'log':
      return <Log close={close} />;
    case 'story':
      return (
        <Dlg title="Morning brief" onClose={close} wide={438}>
          <div className="phonebox">
            <Board area="desk" name="StoryBrief" onDialog={(d) => d === 'close' && close()} />
          </div>
        </Dlg>
      );
    case 'holmes':
      return (
        <Dlg title="Holmes" onClose={close} wide={438}>
          <div className="phonebox">
            <Board area="desk" name="HolmesPhone" onDialog={(d) => d === 'close' && close()} />
          </div>
          <p style={{ fontSize: 13.5 }}>Sample answers. Holmes answers by himself once the AI key is set.</p>
        </Dlg>
      );
    case 'blockers':
      return (
        <Say close={close} title="What Holmes looks for">
          <ul className="plain">
            {[
              ['Afraid of buying at the top', 'Found with Layla H.'],
              ['Afraid of a late handover', 'Off-plan buyers'],
              ['The partner is not convinced', 'Two people decide'],
              ['The bank is not sure', 'No pre-approval yet'],
              ['Too many choices', 'More than five homes sent'],
              ['The fees were a surprise', 'Asked about them late'],
              ['No trust in the agent yet', 'Short answers, slow replies'],
            ].map(([a, b]) => (
              <li key={a}>
                <b>{a}</b>
                {b}
              </li>
            ))}
          </ul>
        </Say>
      );
    case 'rules':
      return (
        <Say close={close} title="Tone and rules">
          <ul className="plain">
            <li>
              <b>Tone</b>Warm, short, in the agent’s own name.
            </li>
            <li>
              <b>Never</b>A promise about prices, another buyer’s name, or the buyer’s limit to the owner’s side.
            </li>
            <li>
              <b>Always</b>The source and the date of a number. Nothing leaves without a person’s yes.
            </li>
          </ul>
        </Say>
      );
    case 'office':
      return (
        <OneLine
          close={close}
          title="The office number"
          label="DLD office number (ORN)"
          hint="It goes on every advert and on the last page of a PDF."
          save={async (v) => {
            await api('/kit', { body: { office_no: v } });
            say('Saved in the brand kit.');
          }}
        />
      );
    case 'targets':
      return (
        <OneLine
          close={close}
          title="December’s target"
          label="Reservations this month"
          first="20"
          hint="The team’s bars are drawn against it."
          save={async (v) => {
            await api('/acts', { body: { screen: 'desk/acts', key: 'target', value: v, label: 'Target set: ' + v + ' reservations' } });
            say('The target is saved.');
          }}
        />
      );
    case 'licence':
      return (
        <OneLine
          close={close}
          title="Add a licence"
          label="Agent, number and the day it ends"
          hint="Until the office number is in, licences are typed here and not checked with DLD."
          save={async (v) => {
            await api('/acts', { body: { screen: 'desk/acts', key: 'licence:' + Date.now(), value: v, label: 'Licence added: ' + v } });
            say('Saved in the Desk’s log.');
          }}
        />
      );
    case 'watch':
      return (
        <Pick
          close={close}
          title={about === 'pick' ? 'Which building is it?' : 'Watch a building'}
          onPick={async (b) => {
            if (about === 'pick') return say('Matched to ' + b.name + '.');
            await api('/acts', { body: { screen: 'desk/acts', key: 'watch:' + b.key, value: true, label: 'Watching ' + b.name } });
            say(b.name + ' is on your watchlist.', { label: 'Open it', href: '/desk/building/' + b.key });
          }}
        />
      );
    case 'connect':
      return (
        <Say close={close} title={about ? 'Connect ' + about : 'Connect a tool'}>
          <p>This connection isn’t built yet. It needs your own account with {about || 'the tool'}, and it comes in its own step.</p>
          <p>Until then the Desk shows the demo agency’s data, marked DEMO.</p>
          <div className="acts">
            <button
              className="btn pri"
              type="button"
              onClick={async () => {
                await api('/acts', { body: { screen: 'desk/acts', key: 'want:' + about, value: true, label: 'Wanted: connect ' + about } }).catch(() => {});
                close();
                say('Noted. It is on the list of connections to build.');
              }}
            >
              Put it on the list
            </button>
          </div>
        </Say>
      );
    case 'upload':
      return (
        <Say close={close} title="Monthly files">
          <p>DLD’s sales and Ejari’s leases go to the Atlas Engine once a month. The engine reads them and publishes new numbers, and all three parts of Atlas follow.</p>
          <p>They are not uploaded here.</p>
        </Say>
      );
    case 'file':
      return (
        <Say close={close} title="Files">
          <p>Keeping files here needs a file store, which is not set up yet. Until then, note where the file is.</p>
          <div className="acts">
            <button className="btn" type="button" onClick={() => close()}>
              Close
            </button>
          </div>
        </Say>
      );
    case 'kit-save':
      return <KitSave close={close} v={arg as { colour: string | null; name: string | null }} />;
    case 'go':
      nav(String(arg));
      return null;
    default:
      return null;
  }
}
function KitSave({ close, v }: { close: () => void; v: { colour: string | null; name: string | null } }) {
  const s = useSend();
  const bad = v.colour && !/^#[0-9a-f]{6}$/i.test(v.colour);
  const lum = (h: string) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = v.colour && !bad ? 1.05 / (lum(v.colour) + 0.05) : null;
  return (
    <Dlg title="Before you save" onClose={close}>
      <p>Drafts change at once. What is already sent stays as it went. Every version of the kit is kept.</p>
      {v.colour && (
        <p style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <i style={{ width: 34, height: 34, borderRadius: 10, background: bad ? '#333' : v.colour }} />
          {bad ? 'That is not a colour code.' : `White words on ${v.colour}: ${ratio?.toFixed(1)} to 1${(ratio ?? 0) < 4.5 ? '. Too light to read: pick a darker one.' : '. Easy to read.'}`}
        </p>
      )}
      {s.problem && <div className="msg bad">{s.problem}</div>}
      <div className="acts">
        <button
          className="btn pri"
          type="button"
          disabled={s.busy || !!bad || (ratio ?? 9) < 4.5}
          onClick={() =>
            void s.run(async () => {
              await api('/kit', { body: { ...(v.colour ? { colour: v.colour } : {}), ...(v.name ? { name: v.name } : {}) } });
              close();
              say('The brand kit is saved.');
            })
          }
        >
          Save the kit
        </button>
      </div>
    </Dlg>
  );
}
function Pick({ close, title, onPick }: { close: () => void; title: string; onPick: (b: Shelf) => void | Promise<void> }) {
  return (
    <Dlg title={title} onClose={close}>
      <BuildingPick
        value={null}
        onPick={(b) => {
          if (b) {
            void onPick(b);
            close();
          }
        }}
      />
      <div style={{ minHeight: 120 }} />
    </Dlg>
  );
}
