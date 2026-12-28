-- The same reading also gives one line for each main page of the Desk (step 2, Raed's ok, 28 Dec 2026).
alter table review add column if not exists pages jsonb not null default '[]';
