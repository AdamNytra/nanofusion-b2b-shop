-- Galerie dalších fotek produktu (hlavní zůstává image_url)
alter table public.products add column if not exists gallery text[] not null default '{}';
grant select (gallery) on public.products to anon, authenticated;
