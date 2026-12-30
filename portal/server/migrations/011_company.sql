-- The company behind the Desk's Company overview (Raed's yes, 30 Dec 2026): people, leads, messages, deals and contracts, money
-- in and out, approvals, meetings, targets, key dates and projects. One row for each record; what each kind holds is written
-- in shared/company.ts. Every figure on the page is counted from these rows.
create table if not exists company_record (
  id         text primary key,
  kind       text not null,
  data       jsonb not null,
  sort       int not null default 0,
  demo       boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists company_record_kind on company_record (kind, sort);

-- What was decided on the page, and the rows as they stood before it, so it can be taken back.
create table if not exists company_act (
  id        bigserial primary key,
  at        timestamptz not null default now(),
  person_id text not null,
  what      text not null,
  before    jsonb not null default '[]',
  undone    boolean not null default false
);
