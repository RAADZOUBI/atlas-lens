-- Atlas portal, the base (24 Dec 2026).
-- One record of each thing, used by the Lens, the Desk and the Studio.
-- A building is not a table: the engine's key is its record, and its facts live in the engine's
-- published files (data/engine/). The portal stores the key and never a score.

create table if not exists portal_secret (
  name        text primary key,
  value       text not null,
  created_at  timestamptz not null default now()
);

create table if not exists agency (
  id                 text primary key,
  name               text not null,
  mark               text,                       -- the two letters in the corner ("DA")
  city               text,
  currency           text not null default 'AED',
  office_no          text,                       -- DLD office number (ORN); empty until the agency gives it
  trade_licence_no   text,
  month_target       int,                        -- reservations a month
  demo               boolean not null default false,
  updated_at         timestamptz not null default now()
);

-- A person is one login. The CEO sees everything; an agent sees their own buyers and deals.
create table if not exists person (
  id               text primary key,             -- the sign-in name
  name             text not null,
  role             text not null check (role in ('ceo', 'agent')),
  title            text,
  photo            text,
  phone            text,
  email            text,
  broker_no        text,
  password_hash    text,                         -- empty until the password is set; no sign-in before that
  password_set_at  timestamptz,
  session_version  int not null default 1,       -- raised to sign a person out everywhere
  active           boolean not null default true,
  sort             int not null default 0,
  demo             boolean not null default false,
  created_at       timestamptz not null default now()
);

-- A buyer, with what they told us. Seen only by the buyer's agent and the CEO.
create table if not exists buyer (
  id           text primary key,
  name         text not null,
  kind         text not null,                    -- End user, Investor
  agent_id     text not null references person (id),
  is_client    boolean not null default false,   -- bought with us
  brief        jsonb not null default '{}',      -- what they asked for
  afile        jsonb not null default '{}',      -- the A.file's ten answers, each with its depth
  afile_pct    int,                              -- how complete the A.file is; the Desk works it out
  phone        text,
  email        text,
  photo        text,
  news_ok      boolean,                          -- yes or no to news; empty = not asked
  news_ok_on   date,
  taste        text,                             -- asked, never guessed
  first_home   boolean,
  residency    text,                             -- resident or national
  income_aed   numeric,
  demo         boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists buyer_agent on buyer (agent_id);

-- One of our listings: a home in a building the engine knows by its key.
create table if not exists listing (
  id             text primary key,
  building_key   text not null,                  -- the engine's key
  name           text not null,
  area           text,
  unit_type      text not null,
  size_ft2       numeric,
  floor          text,
  asking_aed     numeric not null,               -- every sum uses the asking price
  listed_on      date,
  agent_id       text references person (id),    -- the owner's agent
  advert_permit  text,
  leads          int,
  viewings       int,
  status         text not null default 'live' check (status in ('live', 'sold', 'withdrawn')),
  photos         jsonb not null default '[]',
  demo           boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists listing_building on listing (building_key);

create table if not exists deal (
  id             text primary key,
  buyer_id       text references buyer (id),
  client_name    text,                           -- a client who is not one of the profiled buyers
  agent_id       text not null references person (id),
  building_key   text not null,
  listing_id     text references listing (id),
  unit           text,
  price_aed      numeric,
  stage          text not null check (stage in ('enquiry', 'viewing', 'offer', 'reservation', 'spa', 'closed')),
  reserved_on    date,
  last_activity  date,
  next_step      text,
  next_due       date,
  demo           boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists deal_agent on deal (agent_id);
create index if not exists deal_buyer on deal (buyer_id);

create table if not exists task (
  id        text primary key,
  title     text not null,
  owner_id  text not null references person (id),
  due       date,
  done_on   date,
  deal_id   text references deal (id),
  kind      text,
  draft     text,
  demo      boolean not null default false
);

create table if not exists meeting (
  id            text primary key,
  day           date not null,
  time          text,
  kind          text,
  title         text,
  agent_id      text references person (id),
  buyer_id      text references buyer (id),
  building_key  text,
  demo          boolean not null default false
);

-- The agency's own log of the day ("Moved Ahmed R. to offer").
create table if not exists agency_log (
  id         bigserial primary key,
  day        date not null,
  person_id  text references person (id),
  text       text not null,
  demo       boolean not null default false
);

-- Every version of the brand kit is kept.
create table if not exists brand_kit (
  version   int primary key,
  data      jsonb not null,
  saved_by  text references person (id),
  saved_at  timestamptz not null default now()
);

-- A rule a sum uses (the DLD fee, our fee), with where it comes from and when it was checked.
create table if not exists rule (
  id          text primary key,
  label       text not null,
  value       jsonb not null,
  source      text,
  set_by      text,
  checked_on  date,
  updated_at  timestamptz not null default now()
);

-- A piece the Studio makes. A buyer's piece is seen only by the buyer's agent and the CEO;
-- listing and market pieces are seen by everyone.
create table if not exists piece (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null,
  audience       text not null check (audience in ('buyer', 'listing', 'market')),
  title          text,
  buyer_id       text references buyer (id),
  listing_id     text references listing (id),
  building_keys  text[] not null default '{}',
  owner_id       text not null references person (id),
  status         text not null default 'draft' check (status in ('draft', 'waiting_ok', 'sent', 'put_away')),
  data           jsonb not null default '{}',
  demo           boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists piece_buyer on piece (buyer_id);
create index if not exists piece_owner on piece (owner_id);

-- A sent piece is frozen: a copy with every number and its date. Later changes never touch it.
create table if not exists piece_version (
  id               uuid primary key default gen_random_uuid(),
  piece_id         uuid not null references piece (id) on delete cascade,
  version          int not null,
  frozen           jsonb not null,
  frozen_at        timestamptz not null default now(),
  sent_by          text references person (id),
  channel          text,
  share_token      text unique,                  -- the buyer's page: a long random address, no sign-in
  share_open       boolean not null default true,
  share_closed_at  timestamptz,
  unique (piece_id, version)
);

-- What happened: signed in, sent, opened, part read, question, answer, viewing asked.
create table if not exists event (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  kind        text not null,
  actor_id    text references person (id),
  buyer_id    text references buyer (id),
  deal_id     text references deal (id),
  piece_id    uuid references piece (id) on delete cascade,
  version_id  uuid references piece_version (id) on delete cascade,
  data        jsonb not null default '{}',
  demo        boolean not null default false
);
create index if not exists event_at on event (at desc);
create index if not exists event_buyer on event (buyer_id);
create index if not exists event_piece on event (piece_id);

create table if not exists approval (
  id          uuid primary key default gen_random_uuid(),
  piece_id    uuid not null references piece (id) on delete cascade,
  asked_by    text not null references person (id),
  asked_at    timestamptz not null default now(),
  status      text not null default 'waiting' check (status in ('waiting', 'ok', 'sent_back', 'taken_back')),
  decided_by  text references person (id),
  decided_at  timestamptz,
  note        text
);
create index if not exists approval_waiting on approval (status) where status = 'waiting';

-- The demo starts on one day with its story in place. "Reset the demo" brings that start back.
create table if not exists demo_state (
  id            boolean primary key default true check (id),
  demo_day      timestamptz not null,
  seed_version  int not null,
  seeded_at     timestamptz not null default now(),
  resets        int not null default 0
);
