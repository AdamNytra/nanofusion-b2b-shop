-- Druh produktu (pro členění příslušenství: pistole, nástavce, trysky, hadice, spojky)
alter table public.products add column if not exists kind text;
grant select (kind) on public.products to anon, authenticated;
