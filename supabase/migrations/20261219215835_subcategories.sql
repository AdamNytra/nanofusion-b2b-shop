-- Podkategorie: categories.parent_id; barvy na střechy -> Taškové / Plechové
alter table public.categories add column if not exists parent_id uuid references public.categories(id);
create index if not exists categories_parent_idx on public.categories(parent_id);

insert into public.categories (slug, name, sort, parent_id, description)
select 'barvy-taskove', 'Taškové', 61, id,
  'Barvy, penetrace a přísady pro všechny druhy minerálních střešních krytin: betonové tašky, pálené tašky (i engobované, s adhezním můstkem), vláknocementové desky a šablony (eternit) a cementové střešní desky.'
from public.categories where slug = 'barvy-na-strechy'
on conflict (slug) do nothing;

insert into public.categories (slug, name, sort, parent_id, description)
select 'barvy-plechove', 'Plechové', 62, id,
  'Barvy, základy a přísady pro všechny druhy plechových krytin a fasád: pozinkovaný plech (Zn, Zn/Al), hliník, trapézové a vlnité plechy, falcované (drážkové) střechy, plechové tašky a průmyslově lakované plechy (např. zestárlý polyester).'
from public.categories where slug = 'barvy-na-strechy'
on conflict (slug) do nothing;
