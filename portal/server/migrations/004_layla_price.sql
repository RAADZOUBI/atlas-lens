-- Raed, 25 Dec 2026: Layla's deal carries her home's asking price, AED 2.95M, as the listing does.
-- For an agency filled before today; a fresh one gets it from server/seed/story.json. Only the untouched sample row.
update deal set price_aed = 2950000 where id = 'd04' and demo and price_aed = 2750000;
