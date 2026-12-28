-- A job the CEO gives to an agent: one home, and the buyers to show it to.
-- { building_key, listing_id, buyers: [id], given_on }. How far it is, is counted from the pieces, never kept here.
alter table task add column if not exists job jsonb;
