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
  viewing_key?: string | null;
  phone?: string | null;
  email?: string | null;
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
  status: 'draft' | 'waiting_ok' | 'ok' | 'planned' | 'sent' | 'posted' | 'put_away';
  building_keys: string[];
  created_at: string;
  updated_at: string;
  sent_at: string | null;
  asked?: string | null;
  asked_note?: string | null;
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
export type FitHome = Home & { yes?: string | null; no?: string | null; met?: number; of?: number; asks?: [string, boolean | null][] };

let studio: Promise<StudioData> | null = null;
const wake = new Set<() => void>();

export const getStudio = () => (studio ??= api<StudioData>('/studio').catch((e) => { studio = null; throw e; }));
export function refresh(): void {
  studio = null;
  wake.forEach((f) => f());
}
export function onRefresh(f: () => void): () => void {
  wake.add(f);
  return () => void wake.delete(f);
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

// The screen keeps itself up to date: a buyer opens a page, an agent asks for an OK, and it shows here by itself.
type News = { id: number; kind: string; piece_id: string; title: string; buyer: string | null; by: string | null; text: string | null };
let seenTo = 0;
export async function pulse(also?: () => void): Promise<void> {
  const r = await api<{ last: number; news: News[] }>('/pulse?after=' + seenTo).catch(() => null);
  if (!r) return;
  const first = !seenTo, moved = r.last !== seenTo;
  seenTo = r.last;
  if (first || !moved) return;
  refresh();
  also?.();
  const n = r.news[0];
  if (!n) return;
  const who = n.buyer?.split(' ')[0] ?? 'A buyer', by = n.by?.split(' ')[0] ?? 'An agent';
  const t: Record<string, string> = { opened: `${who} opened the page`, question: `${who} asks: “${n.text ?? ''}”`, reply: `${who} replied: “${n.text ?? ''}”`, viewing: `${who} about a viewing: ${n.text ?? ''}`, changed: `${who} says something changed`, answered: `${who} answered your questions`, ok_asked: `${by} asks for your OK: ${n.title}`, ok_given: `The CEO said OK: ${n.title}`, sent_back: `Sent back: “${n.text ?? n.title}”` };
  say((t[n.kind] ?? n.title).slice(0, 140) + (r.news.length > 1 ? ` · and ${r.news.length - 1} more` : ''), { label: 'Open', href: '/studio/open/' + n.piece_id });
}
