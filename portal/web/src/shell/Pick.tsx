import { useMemo, useState } from 'react';
import { useStudio, type Shelf } from '../lib/store';
import { Seal } from './Frame';

// Find a building by a part of its name.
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
