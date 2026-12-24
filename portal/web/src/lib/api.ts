// One small way to talk to the portal's server. Every change carries the portal's own header, and
// the session rides in a cookie the page cannot read.

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api<T>(path: string, opts: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {}): Promise<T> {
  const method = opts.method ?? (opts.body === undefined ? 'GET' : 'POST');
  let res: Response;
  try {
    res = await fetch('/api' + path, {
      method,
      credentials: 'same-origin',
      headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Atlas': '1' },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiError(0, 'offline', 'The portal can’t be reached. Check the connection and try again.');
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* an empty or non-JSON answer */
  }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(res.status, d.error ?? 'error', d.message ?? 'Something went wrong.');
  }
  return data as T;
}

export type Me = { id: string; name: string; role: 'ceo' | 'agent'; title: string | null; photo: string | null; desk: boolean };

export type Portal = {
  me: Me;
  agency: {
    name: string;
    mark: string | null;
    demo: boolean;
    people?: number;
    open_deals?: number;
    deals?: number;
    listings?: number;
    buyers?: number;
  } | null;
  demo: { demo_day: string; seeded_at: string; resets: number } | null;
  engine: { ok: boolean; engine: string | null; data_as_of: string | null; files: number };
  version: string;
};

export function day(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00+04:00' : iso);
  if (Number.isNaN(d.getTime())) return '—';
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dubai',
    weekday: withTime ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: withTime ? '2-digit' : undefined,
    minute: withTime ? '2-digit' : undefined,
    hour12: false,
  });
  return f.format(d).replace(',', '');
}
