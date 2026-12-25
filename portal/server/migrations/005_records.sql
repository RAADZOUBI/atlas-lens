-- The records behind every Desk and Studio page (Raed, 25 Dec 2026: "all works, all connected, all integrated").
-- Before this, invoices, licences, calls, blockers and drafts lived only in the drawings of the pages.

alter table buyer
  add column if not exists limit_aed numeric,
  add column if not exists source text,
  add column if not exists enquired_on date,
  add column if not exists last_talk date,
  add column if not exists prefers text,                        -- WhatsApp, Email, Call
  add column if not exists angle text,
  add column if not exists blockers jsonb not null default '[]', -- [{id,title,found_on,seen[],say,status}]
  add column if not exists matches  jsonb not null default '[]', -- Life Match, sample until the engine publishes it
  add column if not exists moments  jsonb not null default '[]', -- [{id,on,title,note,done}]
  add column if not exists care     jsonb not null default '{}'; -- clients: health, what they own, why they bought

alter table listing
  add column if not exists owner_name text,
  add column if not exists permit_ends date,
  add column if not exists spend_aed numeric,
  add column if not exists leads_pf int,
  add column if not exists leads_by int,
  add column if not exists offers int,
  add column if not exists plan jsonb,                          -- the payment plan, for an off-plan home
  add column if not exists facts jsonb not null default '{}';   -- what the owner told us: parking, view, floor

alter table person
  add column if not exists month_target int,
  add column if not exists first_reply_min int,
  add column if not exists fee_share numeric not null default 0.5;

alter table deal
  add column if not exists opened_on date,
  add column if not exists source text,
  add column if not exists steps jsonb not null default '{}',   -- the closing checklist: step id -> {done_on, note}
  add column if not exists offers jsonb not null default '[]',  -- [{id,by,aed,on,note}]
  add column if not exists lost_on date;

alter table task add column if not exists created_at timestamptz not null default now();
alter table meeting add column if not exists minutes int not null default 60, add column if not exists done_on date, add column if not exists note text;

create table if not exists touch (                              -- everything that happened with a buyer or on a deal
  id         bigserial primary key,
  buyer_id   text references buyer (id) on delete cascade,
  deal_id    text references deal (id) on delete cascade,
  day        date not null,
  kind       text not null,                                     -- enquiry, call, message, meeting, viewing, holmes, form, note, offer, stage
  title      text not null,
  note       text,
  by_id      text references person (id),
  demo       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists touch_buyer on touch (buyer_id);
create index if not exists touch_deal on touch (deal_id);

create table if not exists reply (                              -- a message waiting for a person's yes
  id          text primary key default gen_random_uuid()::text,
  buyer_id    text references buyer (id) on delete cascade,
  deal_id     text references deal (id) on delete cascade,
  listing_id  text references listing (id) on delete cascade,
  to_name     text not null,
  title       text not null,
  why         text,
  source      text,                                             -- DESK, ENGINE, DLD
  channel     text not null default 'WhatsApp',
  text        text not null,
  facts       jsonb not null default '[]',                      -- [[what, value, source]]
  from_id     text references person (id),
  status      text not null default 'waiting' check (status in ('waiting', 'approved', 'skipped')),
  later_until date,
  decided_by  text references person (id),
  decided_at  timestamptz,
  demo        boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists invoice (
  id        text primary key default gen_random_uuid()::text,
  deal_id   text references deal (id) on delete cascade,
  payer     text not null,
  payer_kind text not null default 'seller',                    -- seller, developer, dld (paid at the transfer)
  amount    numeric not null,
  status    text not null check (status in ('draft', 'sent', 'paid', 'expected')),
  due_on    date,
  sent_on   date,
  paid_on   date,
  demo      boolean not null default false
);

create table if not exists licence (
  id        text primary key default gen_random_uuid()::text,
  kind      text not null check (kind in ('broker', 'trade', 'office')),
  person_id text references person (id) on delete cascade,
  number    text,
  ends_on   date,
  renewal   text,                                               -- started, reminder
  demo      boolean not null default false
);

create table if not exists watch (
  person_id text not null references person (id) on delete cascade,
  key       text not null,                                      -- a building key, or p:<DLD project number>
  alerts    jsonb not null default '["Rating","Price","Sales","Handover"]',
  added_at  timestamptz not null default now(),
  primary key (person_id, key)
);

create table if not exists seen (                               -- alerts a person has read
  person_id text not null references person (id) on delete cascade,
  key       text not null,
  at        timestamptz not null default now(),
  primary key (person_id, key)
);

create table if not exists picture (                            -- the agency's own photos and logo
  id           uuid primary key default gen_random_uuid(),
  building_key text,
  listing_id   text references listing (id) on delete cascade,
  kind         text not null default 'photo',                   -- photo, plan, logo, person
  name         text not null,
  mime         text not null,
  bytes        bytea not null,
  w            int,
  h            int,
  by_id        text references person (id),
  at           timestamptz not null default now()
);

create table if not exists link_state (                         -- what the agency says about each outside system
  id     text primary key,
  state  text not null,                                         -- asked, connected
  note   text,
  by_id  text references person (id),
  at     timestamptz not null default now()
);

alter table piece drop constraint if exists piece_status_check;
alter table piece add constraint piece_status_check check (status in ('draft', 'waiting_ok', 'ok', 'planned', 'sent', 'posted', 'put_away'));
alter table piece add column if not exists planned_on date;
alter table piece add column if not exists out_on timestamptz;
