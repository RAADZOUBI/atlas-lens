import { useEffect, useState } from 'react';
import type { Home, Piece } from '../../../shared/piece';
import { api } from './api';

// What the screens share: the buildings, our listings, the buyers this person may see, the pieces.

export type Shelf = {
  key: string;
  name: string;
  short: string;
  tower: string | null;
  area: string;
  rating: string | null;
  outlook: number | null;
  picture: { src: string; label: string } | null;
  off_plan: boolean | null;
  unit: { type: string; price_aed: number } | null;
};
export type Listing = {
  id: string;
  building_key: string;
  name: string;
  area: string;
  unit_type: string;
  size_ft2: number | null;
  asking_aed: number;
  leads: number | null;
  viewings: number | null;
  agent_id: string | null;
  agent_name: string | null;
  advert_permit: string | null;
};
export type Match = { key: string | null; name: string; score: number | null; yes: string | null; no: string | null };
export type Buyer = {
  id: string;
  name: string;
  kind: string;
  agent_id: string;
  agent: string;
  is_client: boolean;
  brief: { areas?: string[]; beds?: string; stage?: string; max_aed_ft2?: number; max_aed?: number; min_rating?: string; note?: string };
  afile_pct: number | null;
  photo: string | null;
  stage: string;
  where: string;
  limit_aed: number | null;
  chips: string[];
  blockers: number;
  blocker: string | null;
  blocker_src: string | null;
  viewing: string | null;
  angle: string;
  missing: string[];
  matches: Match[];
};
export type PieceRow = {
  id: string;
  seq: number;
  kind: string;
  audience: string;
  title: string;
  buyer_id: string | null;
  buyer: string | null;
  owner_id: string;
  owner: string;
  status: 'draft' | 'waiting_ok' | 'sent' | 'put_away';
  building_keys: string[];
  created_at: string;
  updated_at: string;
  sent_at: string | null;
  opens: number;
  waiting: number;
  data?: Piece;
};
export type StudioData = {
  buildings: Shelf[];
  listings: Listing[];
  today: string[];
  buyers: Buyer[];
  pieces: PieceRow[];
  waiting: number;
  data_as_of: string | null;
  projects: number;
};
export type Deal = {
  id: string;
  buyer_id: string | null;
  buyer_name: string | null;
  client_name: string | null;
  agent_id: string;
  building_key: string;
  unit: string | null;
  price_aed: string | number | null;
  stage: string;
  next_step: string | null;
  next_due: string | null;
  last_activity: string | null;
  reserved_on: string | null;
  demo: boolean;
};
export type FitHome = Home & { yes?: string | null; no?: string | null };

let studio: Promise<StudioData> | null = null;
let deals: Promise<Deal[]> | null = null;
const wake = new Set<() => void>();

export const getStudio = () => (studio ??= api<StudioData>('/studio').catch((e) => { studio = null; throw e; }));
export const getDeals = () => (deals ??= api<{ deals: Deal[] }>('/deals').then((r) => r.deals).catch((e) => { deals = null; throw e; }));
export function refresh(): void {
  studio = null;
  deals = null;
  wake.forEach((f) => f());
}
export function useStudio(): { data: StudioData | null; problem: string | null } {
  const [data, setData] = useState<StudioData | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    const load = () =>
      getStudio().then(
        (d) => on && setData(d),
        (e) => on && setProblem(e instanceof Error ? e.message : 'It did not load.'),
      );
    void load();
    wake.add(load);
    return () => {
      on = false;
      wake.delete(load);
    };
  }, []);
  return { data, problem };
}

// One line at the foot of the screen that says what just happened, with a way back where there is one.
export type Say = { id: number; text: string; act?: { label: string; run?: () => void; href?: string } };
let list: Say[] = [];
let n = 0;
const hear = new Set<(l: Say[]) => void>();
export function say(text: string, act?: Say['act']): void {
  const s = { id: ++n, text, act };
  list = [...list.slice(-1), s];
  hear.forEach((f) => f(list));
  window.setTimeout(() => {
    list = list.filter((x) => x !== s);
    hear.forEach((f) => f(list));
  }, act ? 7000 : 4200);
}
export function hush(id: number): void {
  list = list.filter((x) => x.id !== id);
  hear.forEach((f) => f(list));
}
export function useSays(): Say[] {
  const [l, set] = useState(list);
  useEffect(() => {
    hear.add(set);
    return () => void hear.delete(set);
  }, []);
  return l;
}
export async function copyText(t: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    const a = document.createElement('textarea');
    a.value = t;
    a.style.position = 'fixed';
    a.style.opacity = '0';
    document.body.append(a);
    a.select();
    const ok = document.execCommand('copy');
    a.remove();
    return ok;
  }
}

// A file made in the page and saved to the person's computer.
export function file(name: string, text: string, type = 'text/csv'): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([(type === 'text/csv' ? '\ufeff' : '') + text], { type }));
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
