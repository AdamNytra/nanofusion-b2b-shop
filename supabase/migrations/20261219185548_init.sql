-- NANOfusion B2B e-shop: základní schéma
-- Ceny jsou vždy bez DPH. Ceny vidí jen schválení firemní zákazníci a admin.
-- Proces: objednávka -> proforma faktura -> platba -> objednání u dodavatele -> odeslání.

create extension if not exists pgcrypto;

-- Ceníky (např. "Základní", "Partner A")
create table public.price_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- Firmy (zákazníci)
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  ico text not null unique,
  dic text,
  street text,
  city text,
  zip text,
  price_list_id uuid references public.price_lists(id) on delete set null,
  -- proforma = platba předem; invoice = ověřený klient, faktura se splatností
  payment_method text not null default 'proforma' check (payment_method in ('proforma', 'invoice')),
  payment_terms_days int not null default 14,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Uživatelé (navázaní na auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  category_id uuid not null references public.categories(id),
  surfaces text[] not null default '{}' check (surfaces <@ array['strechy','fasady','dlazby']),
  unit text not null default 'ks',
  pack_size text,
  base_price numeric(12,2),
  vat_rate numeric(4,2) not null default 21,
  lead_time text, -- dodací lhůta, např. '5–7 pracovních dnů'
  supplier text, -- interní: dodavatel (zákazník nevidí)
  supplier_code text, -- interní: kód u dodavatele
  image_url text,
  sds_url text, -- bezpečnostní list
  tds_url text, -- technický list
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);

-- Ceny v ceníku, volitelně s množstevní hranicí
create table public.price_list_items (
  price_list_id uuid not null references public.price_lists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  min_qty int not null default 1 check (min_qty >= 1),
  price numeric(12,2) not null check (price >= 0),
  primary key (price_list_id, product_id, min_qty)
);
create index price_list_items_product_idx on public.price_list_items(product_id);

create sequence public.order_number_seq start 1;
create sequence public.proforma_number_seq start 1;

-- Údaje prodávajícího pro proforma faktury (jeden řádek)
create table public.seller_settings (
  id int primary key default 1 check (id = 1),
  name text not null default '[NÁZEV FIRMY]',
  ico text,
  dic text,
  vat_payer boolean not null default true,
  street text,
  city text,
  zip text,
  bank_account text, -- např. 123456789/0100
  iban text,
  email text,
  phone text default '+420 774 509 409',
  web text default 'nanofusion.cz',
  proforma_due_days int not null default 7
);
insert into public.seller_settings (id) values (1);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('OBJ-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 5, '0')),
  company_id uuid not null references public.companies(id),
  user_id uuid not null references auth.users(id),
  kind text not null default 'order' check (kind in ('order', 'quote')),
  status text not null default 'submitted' check (status in
    ('submitted', 'proforma_issued', 'paid', 'ordered_from_supplier', 'shipped', 'invoiced', 'done', 'cancelled')),
  note text,
  shipping_address text,
  total_net numeric(12,2) not null default 0,
  total_vat numeric(12,2) not null default 0,
  total_gross numeric(12,2) not null default 0,
  proforma_number text unique,
  proforma_issued_at timestamptz,
  proforma_due_date date,
  variable_symbol text,
  paid_at timestamptz,
  supplier_ordered_at timestamptz,
  shipped_at timestamptz,
  tracking_number text,
  payment_method text not null default 'proforma' check (payment_method in ('proforma', 'invoice')),
  invoice_number text unique, -- faktura u klientů na splatnost (zatím ručně / z účetnictví)
  invoice_due_date date,
  created_at timestamptz not null default now()
);
create index orders_company_idx on public.orders(company_id, created_at desc);
create index orders_user_idx on public.orders(user_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  code text not null,
  name text not null,
  qty int not null check (qty > 0),
  unit text not null default 'ks',
  unit_price numeric(12,2),
  vat_rate numeric(4,2) not null default 21
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);
create index companies_price_list_idx on public.companies(price_list_id);
create index profiles_company_idx on public.profiles(company_id);

-- ---------- Pomocné funkce ----------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.my_company_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.company_id from public.profiles p
  join public.companies c on c.id = p.company_id
  where p.id = auth.uid() and c.approved;
$$;

-- Cena produktu pro přihlášenou firmu při daném množství (null = cena po dohodě / nepřihlášen)
create or replace function public.price_for(p_product uuid, p_qty int default 1) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare v_list uuid; v_price numeric;
begin
  if public.my_company_id() is null and not public.is_admin() then
    return null;
  end if;
  select c.price_list_id into v_list from public.companies c where c.id = public.my_company_id();
  if v_list is not null then
    select i.price into v_price from public.price_list_items i
    where i.price_list_id = v_list and i.product_id = p_product and i.min_qty <= greatest(p_qty, 1)
    order by i.min_qty desc limit 1;
  end if;
  if v_price is null then
    select p.base_price into v_price from public.products p where p.id = p_product;
  end if;
  return v_price;
end $$;

-- Ceny celého katalogu pro přihlášenou firmu (1 ks)
create or replace function public.catalog_prices()
returns table (product_id uuid, price numeric)
language sql stable security definer set search_path = '' as $$
  select p.id, public.price_for(p.id, 1) from public.products p where p.active;
$$;

-- Vystaví proforma fakturu k objednávce (číslo, splatnost, variabilní symbol)
create or replace function public.issue_proforma_internal(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_num int; v_days int;
begin
  select proforma_due_days into v_days from public.seller_settings where id = 1;
  v_num := nextval('public.proforma_number_seq');
  update public.orders set
    proforma_number = 'PF' || to_char(now(), 'YYYY') || lpad(v_num::text, 5, '0'),
    variable_symbol = to_char(now(), 'YYYY') || lpad(v_num::text, 5, '0'),
    proforma_issued_at = now(),
    proforma_due_date = (now() + make_interval(days => coalesce(v_days, 7)))::date,
    status = 'proforma_issued'
  where id = p_order and proforma_number is null;
end $$;
revoke execute on function public.issue_proforma_internal(uuid) from public, anon, authenticated;

-- Admin: ruční vystavení proformy (např. u poptávky převedené na objednávku)
create or replace function public.issue_proforma(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Jen pro správce.'; end if;
  if exists (select 1 from public.order_items where order_id = p_order and unit_price is null) then
    raise exception 'Nejdřív doplňte ceny všech položek.';
  end if;
  update public.orders set kind = 'order' where id = p_order;
  perform public.issue_proforma_internal(p_order);
end $$;

-- Přepočet součtů objednávky
create or replace function public.recalc_order(p_order uuid) returns void
language sql security definer set search_path = '' as $$
  update public.orders o set
    total_net = t.net, total_vat = t.vat, total_gross = t.net + t.vat
  from (select coalesce(sum(coalesce(unit_price, 0) * qty), 0) as net,
               coalesce(sum(round(coalesce(unit_price, 0) * qty * vat_rate / 100, 2)), 0) as vat
        from public.order_items where order_id = p_order) t
  where o.id = p_order;
$$;

-- Admin: doplnění / úprava ceny položky (např. u produktu „cena na dotaz“)
create or replace function public.set_item_price(p_item uuid, p_price numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order uuid;
begin
  if not public.is_admin() then raise exception 'Jen pro správce.'; end if;
  update public.order_items set unit_price = p_price where id = p_item returning order_id into v_order;
  perform public.recalc_order(v_order);
end $$;

-- Admin: posun stavu objednávky
create or replace function public.set_order_status(p_order uuid, p_status text, p_tracking text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Jen pro správce.'; end if;
  update public.orders set
    status = p_status,
    paid_at = case when p_status = 'paid' then coalesce(paid_at, now()) else paid_at end,
    supplier_ordered_at = case when p_status = 'ordered_from_supplier' then coalesce(supplier_ordered_at, now()) else supplier_ordered_at end,
    shipped_at = case when p_status = 'shipped' then coalesce(shipped_at, now()) else shipped_at end,
    invoice_due_date = case when p_status = 'invoiced' then coalesce(invoice_due_date,
      (now() + make_interval(days => (select c.payment_terms_days from public.companies c where c.id = company_id)))::date)
      else invoice_due_date end,
    tracking_number = coalesce(p_tracking, tracking_number)
  where id = p_order;
end $$;

-- Odeslání objednávky / poptávky. Ceny se počítají na serveru.
-- U objednávky se rovnou vystaví proforma faktura.
-- p_items: [{"code": "NF-HD-20", "qty": 2}, ...]
create or replace function public.submit_order(p_items jsonb, p_note text default null, p_kind text default 'order',
                                               p_shipping_address text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare v_company uuid; v_order uuid; v_number text; r record; v_price numeric;
        v_net numeric := 0; v_vat numeric := 0; v_vat_payer boolean; v_method text;
begin
  v_company := public.my_company_id();
  if v_company is null then
    raise exception 'Účet zatím není schválený pro objednávky.';
  end if;
  if p_kind not in ('order', 'quote') then raise exception 'Neplatný typ.'; end if;
  if jsonb_array_length(coalesce(p_items, '[]'::jsonb)) = 0 then raise exception 'Objednávka je prázdná.'; end if;
  select vat_payer into v_vat_payer from public.seller_settings where id = 1;
  select payment_method into v_method from public.companies where id = v_company;

  insert into public.orders (company_id, user_id, kind, note, shipping_address, payment_method)
  values (v_company, auth.uid(), p_kind, left(p_note, 2000), left(p_shipping_address, 500), v_method)
  returning id, number into v_order, v_number;

  for r in
    select p.id, p.code, p.name, p.unit, p.vat_rate, sum((x->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) x
    join public.products p on p.code = upper(trim(x->>'code')) and p.active
    where (x->>'qty')::int > 0
    group by p.id, p.code, p.name, p.unit, p.vat_rate
  loop
    v_price := public.price_for(r.id, r.qty);
    insert into public.order_items (order_id, product_id, code, name, qty, unit, unit_price, vat_rate)
    values (v_order, r.id, r.code, r.name, r.qty, r.unit, v_price, case when v_vat_payer then r.vat_rate else 0 end);
    v_net := v_net + coalesce(v_price, 0) * r.qty;
    if v_vat_payer then v_vat := v_vat + round(coalesce(v_price, 0) * r.qty * r.vat_rate / 100, 2); end if;
  end loop;

  if not exists (select 1 from public.order_items where order_id = v_order) then
    raise exception 'Žádný z produktů nebyl nalezen.';
  end if;
  update public.orders set total_net = v_net, total_vat = v_vat, total_gross = v_net + v_vat where id = v_order;

  -- Proformu vystavíme jen když mají všechny položky cenu; jinak ji doplní správce.
  if p_kind = 'order' and v_method = 'proforma' and not exists (select 1 from public.order_items where order_id = v_order and unit_price is null) then
    perform public.issue_proforma_internal(v_order);
  end if;
  return v_number;
end $$;

-- Po registraci uživatele založí profil a firmu (čeká na schválení)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_company uuid; v_ico text := nullif(trim(new.raw_user_meta_data->>'ico'), '');
begin
  if v_ico is not null then
    select id into v_company from public.companies where ico = v_ico;
    if v_company is null then
      insert into public.companies (name, ico, dic, city)
      values (coalesce(new.raw_user_meta_data->>'company_name', v_ico), v_ico,
              new.raw_user_meta_data->>'dic', new.raw_user_meta_data->>'city')
      returning id into v_company;
    end if;
  end if;
  insert into public.profiles (id, company_id, full_name, phone)
  values (new.id, v_company, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Zabezpečení (RLS) ----------

alter table public.price_lists enable row level security;
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.price_list_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.seller_settings enable row level security;

-- Katalog vidí každý, ale sloupec base_price ne (ceny jdou přes price_for / catalog_prices)
create policy "categories public" on public.categories for select using (true);
create policy "products public" on public.products for select using (active or (select public.is_admin()));
revoke select on public.products from anon, authenticated;
grant select (id, code, name, description, category_id, surfaces, unit, pack_size, vat_rate, lead_time,
              image_url, sds_url, tds_url, active, created_at, updated_at)
  on public.products to anon, authenticated;

create policy "profiles own" on public.profiles for select using (id = (select auth.uid()) or (select public.is_admin()));
create policy "companies own" on public.companies for select
  using (id = (select company_id from public.profiles where id = (select auth.uid())) or (select public.is_admin()));
create policy "orders own company" on public.orders for select
  using (company_id = (select public.my_company_id()) or (select public.is_admin()));
create policy "order items own company" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id
                 and (o.company_id = (select public.my_company_id()) or (select public.is_admin()))));
create policy "seller visible to users" on public.seller_settings for select to authenticated using (true);

-- Admin spravuje vše
create policy "admin write price_lists" on public.price_lists for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write companies" on public.companies for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write profiles" on public.profiles for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write categories" on public.categories for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write products" on public.products for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write price_list_items" on public.price_list_items for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write orders" on public.orders for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write order_items" on public.order_items for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin write seller" on public.seller_settings for all using ((select public.is_admin())) with check ((select public.is_admin()));

revoke execute on function public.submit_order(jsonb, text, text, text) from public, anon;
grant execute on function public.submit_order(jsonb, text, text, text) to authenticated;
revoke execute on function public.issue_proforma(uuid) from public, anon;
grant execute on function public.issue_proforma(uuid) to authenticated;
revoke execute on function public.set_order_status(uuid, text, text) from public, anon;
grant execute on function public.set_order_status(uuid, text, text) to authenticated;
revoke execute on function public.set_item_price(uuid, numeric) from public, anon;
grant execute on function public.set_item_price(uuid, numeric) to authenticated;
revoke execute on function public.recalc_order(uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------- Výchozí data ----------
insert into public.price_lists (name) values ('Základní');

insert into public.categories (slug, name, sort) values
  ('vysokotlake-cistice', 'Vysokotlaké čističe', 10),
  ('cerpadla', 'Čerpadla', 20),
  ('nanaseni-chemie', 'Nanášení chemie', 30),
  ('cistici-chemie', 'Čisticí chemie', 40),
  ('impregnace', 'Impregnace', 50),
  ('barvy-na-strechy', 'Barvy na střechy', 60),
  ('prislusenstvi', 'Příslušenství', 70);
