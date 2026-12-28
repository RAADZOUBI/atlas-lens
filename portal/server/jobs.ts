import type { Job } from '../shared/desk';
import type { Q } from './db';

// How far a job is, for each buyer: read from the pieces made for that buyer about that home. Nothing is typed in by hand.
export type State = NonNullable<Job['state']>[string];
export async function jobStates(q: Q, jobs: Job[]): Promise<Record<string, State>[]> {
  const ids = [...new Set(jobs.flatMap((j) => j.buyers))];
  if (!ids.length) return jobs.map(() => ({}));
  const r = (
    await q.query(
      `select x.buyer_id, x.building_keys, x.status, exists (select 1 from piece_version v where v.piece_id = x.id) as sent,
         exists (select 1 from event e where e.piece_id = x.id and e.kind = 'opened') as opened,
         exists (select 1 from event e where e.piece_id = x.id and e.kind in ('question','reply','viewing','changed','answered')) as replied
       from piece x where x.buyer_id = any($1) and x.status <> 'put_away' and x.kind in ('proposal','comparison','offer')`,
      [ids],
    )
  ).rows as { buyer_id: string; building_keys: string[]; status: string; sent: boolean; opened: boolean; replied: boolean }[];
  const RANK: State[] = ['none', 'draft', 'sent', 'opened', 'replied'];
  return jobs.map((j) =>
    Object.fromEntries(
      j.buyers.map((b) => {
        const best = r.filter((x) => x.buyer_id === b && x.building_keys.includes(j.building_key)).map((x) => (x.sent ? (x.replied ? 4 : x.opened ? 3 : 2) : 1));
        return [b, RANK[Math.max(0, ...best)]];
      }),
    ),
  );
}
// A job is done when every buyer in it has been sent the home.
export async function closeJobs(q: Q, buyer: string | null, keys: string[], today: string): Promise<void> {
  if (!buyer) return;
  const open = (await q.query(`select id, job from task where done_on is null and job is not null and job->'buyers' ? $1`, [buyer])).rows as { id: string; job: Job }[];
  const mine = open.filter((t) => keys.includes(t.job.building_key));
  const st = await jobStates(q, mine.map((t) => t.job));
  for (const [i, t] of mine.entries()) if (Object.values(st[i]).every((s) => s !== 'none' && s !== 'draft')) await q.query('update task set done_on = $2 where id = $1', [t.id, today]);
}
