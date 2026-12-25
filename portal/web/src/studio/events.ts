import type { PieceRow, Shelf } from '../lib/store';

// What happened to a piece, in words.
const STAGE: Record<string, string> = { enquiry: 'Enquiry', viewing: 'Viewing', offer: 'Offer', reservation: 'Reservation', spa: 'SPA signed', closed: 'Closed' };
type Ev = { id: number; at: string; kind: string; data: Record<string, string> | null; by: string | null; title?: string; piece_id?: string };
export const EVENT: Record<string, (d: Record<string, string>, by: string | null) => string> = {
  sent: (d) => `Sent${d.version ? ', version ' + d.version : ''}`,
  opened: () => 'The page was opened',
  read: (d) => 'Read: ' + (({ brief: 'the brief', compare: 'the comparison', match: 'how it fits', score: 'the score card', fair: 'the fair price', fees: 'the fees', plan: 'the payment plan', risk: 'the risk facts', map: 'around it', photos: 'the pictures', market: 'the market', offer: 'the price offer', note: 'the cover note' }) as Record<string, string>)[d.part] ,
  asked: (d) => `Asked the page: “${d.q}”`,
  question: (d) => `Asked: “${d.text}”`,
  reply: (d) => `Replied: “${d.text}”`,
  viewing: (d) => `Viewing: ${d.text}`,
  changed: (d) => `Something changed: “${d.text}”`,
  answered: (d) => `Answered: ${d.text}`,
  agent_answer: (d, by) => `${by ?? 'The agent'} answered: “${d.text}”`,
  piece_made: () => 'The draft was made',
  ok_asked: (_d, by) => `${by ?? 'The agent'} asked for the CEO’s OK`,
  ok_given: () => 'The CEO said OK',
  sent_back: (d) => 'Sent back' + (d.note ? `: “${d.note}”` : ''),
  sharing_stopped: () => 'Sharing was stopped',
  sharing_on: () => 'Sharing is on again',
  deal_added: () => 'The deal was added',
  deal_changed: (d) => `Now: ${STAGE[d.stage] ?? d.stage}${d.next_step ? ' · next: ' + d.next_step : ''}${d.note ? ' · ' + d.note : ''}`,
};
export const evText = (e: Ev) => EVENT[e.kind]?.(e.data ?? {}, e.by) ?? null;
export const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));


export type BuildingFull = {
  building: Shelf & { handover: string | null; odds_3y: number | null; odds_1y?: number | null; place: { rank: number; of: number; fifth: string } | null; risk: string | null; risk_note: string | null; net_yield: number | null; usual_error: number | null; life: { places: number | null; brands: number | null; beach_km: number | null; schools: number | null; rank: number | null }; units: { type: string; price_aed: number | null; size_ft2: number | null; fair_ft2: number | null; net_yield: number | null; sales_12m: number | null }[]; pictures: { src: string; label: string; name: string }[]; developer?: string | null; project?: string | null };
  listings: { id: string; unit_type: string; size_ft2: number | null; asking_aed: number; agent_name: string | null; leads: number | null; viewings: number | null; listed_on: string | null }[];
  deals: { id: string; who: string; unit: string | null; price_aed: number; stage: string; next_step: string | null; agent: string }[];
  fits: { id: string; name: string; kind: string; afile_pct: number | null; score: number | null; yes: string | null; no: string | null; blocker: string | null }[];
  made: PieceRow[];
  towers: Shelf[];
  plan: { stages: [string, number][]; handover: string; parts: number } | null;
  data_as_of: string | null;
};
