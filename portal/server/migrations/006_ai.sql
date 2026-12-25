-- What the AI was asked for and what it cost. Never the question or the answer: only who, where, how much.
-- "Reset the demo" leaves it alone, or the monthly limit would start again with every reset.
create table if not exists ai_use (
  id        bigserial primary key,
  at        timestamptz not null default now(),
  person_id text not null,
  place     text not null,                                      -- today, holmes, debrief, studio
  calls     int not null default 0,
  tokens_in bigint not null default 0,                          -- everything read, from the cache or not
  tokens_out bigint not null default 0,
  usd       numeric(12, 6) not null default 0,
  ended     text                                                -- ok, or why it stopped
);
create index if not exists ai_use_at on ai_use (at);
