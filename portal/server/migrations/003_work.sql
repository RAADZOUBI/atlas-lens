-- What people do on the approved pages, and the pieces the Studio makes (24 Dec 2026).

-- One small thing done on a page: approved, nudged, ticked, edited, put off. It is kept by the page and
-- the place on it, so it is still there after a reload and for everyone who may open that page.
create table if not exists act (
  screen   text not null,
  key      text not null,
  value    jsonb not null default 'true',
  label    text,
  by_id    text references person (id),
  at       timestamptz not null default now(),
  primary key (screen, key)
);
create index if not exists act_at on act (at desc);

alter table piece add column if not exists seq bigserial;
create index if not exists piece_version_token on piece_version (share_token);
