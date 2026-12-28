-- Today.ai reads the whole company and says what to do first (Raed's yes, 28 Dec 2026).
-- One row for each time it read: what it saw (a fingerprint of the records), what it said, how it ended.
create table if not exists review (
  id     bigserial primary key,
  at     timestamptz not null default now(),
  day    date not null,                    -- the agency's own day
  mark   text not null,                    -- the records as they were; when it differs, something important changed
  why    text not null,                    -- first, change, asked
  read   jsonb not null default '{}',      -- how much it read: buyers, deals, homes, people
  items  jsonb not null default '[]',      -- at most five things, checked
  ended  text                              -- empty while it reads; ok, or why it stopped
);
create index if not exists review_at on review (at desc);

-- What the person did with a thing. `stamp` is the record as it stood then: while it stands like that, the thing stays away.
create table if not exists review_act (
  id        bigserial primary key,
  at        timestamptz not null default now(),
  review_id bigint references review (id) on delete cascade,
  person_id text not null,
  key       text not null,                 -- buyer:layla, listing:l05, deal:d08, person:james, page:finance
  title     text not null,
  how       text not null check (how in ('done', 'skipped')),
  stamp     text not null
);
create index if not exists review_act_key on review_act (key, at desc);
