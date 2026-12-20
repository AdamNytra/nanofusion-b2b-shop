-- Krok nátěrového systému: podklad (penetrace/základ/antikoroze), barva (vrchní nátěr), prisada
alter table public.products add column if not exists system_step text
  check (system_step in ('podklad','barva','prisada'));
grant select (system_step) on public.products to anon, authenticated;
