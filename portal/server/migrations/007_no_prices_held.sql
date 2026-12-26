-- "Prices held." is out of public pieces (Raed, 26 Dec 2026): it stood on the yearly price alone. The words by rule no
-- longer say it (shared/media.ts); this takes it out of what was saved before and has not gone out. +0.4% is the number
-- those pieces already carry. What was sent or posted stays as it went.
update piece
   set data = replace(replace(replace(data::text,
         ' Prices held.', ''),
         'Prices held.', 'Prices in the same buildings: +0.4% this year.'),
         'The same homes cost about the same than last year.', '+0.4% on last year, in the same buildings.')::jsonb,
       updated_at = now()
 where status not in ('sent', 'posted')
   and (data::text like '%Prices held.%' or data::text like '%The same homes cost about the same than last year.%');
