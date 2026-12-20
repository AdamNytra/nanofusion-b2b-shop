-- Příprava podkladu a Aplikace u produktu, krok nátěrového systému „cisteni“
alter table public.products add column if not exists prep_text text;
alter table public.products add column if not exists application_text text;
grant select (prep_text, application_text) on public.products to anon, authenticated;
alter table public.products drop constraint if exists products_system_step_check;
alter table public.products add constraint products_system_step_check
  check (system_step in ('cisteni','podklad','barva','prisada'));
