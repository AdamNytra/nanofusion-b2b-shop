-- Technické parametry produktu ([{"k":"Tlak","v":"30–220 bar"}, ...]) a interní nákupní cena (zákazníci ji nevidí).
alter table public.products
  add column if not exists params jsonb not null default '[]'::jsonb,
  add column if not exists purchase_price numeric(12,2);
grant select (params) on public.products to anon, authenticated;
