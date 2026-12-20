-- Produkt může být zobrazen ve více podkategoriích (např. impregnace na střechy i dlažby)
alter table public.products add column if not exists extra_category_ids uuid[] not null default '{}';
grant select (extra_category_ids) on public.products to anon, authenticated;
