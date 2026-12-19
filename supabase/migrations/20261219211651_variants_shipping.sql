-- Varianty (odstíny) – produkty se stejným group_code se v katalogu zobrazí jako jeden řádek s výběrem odstínu.
-- Hmotnost pro výpočet dopravy. Doprava v objednávce (zdarma od seller_settings.shipping_free_from bez DPH).
alter table public.products
  add column if not exists group_code text,
  add column if not exists group_name text,
  add column if not exists variant_name text,
  add column if not exists variant_color text,
  add column if not exists weight_kg numeric(8,2);
create index if not exists products_group_code_idx on public.products (group_code);
grant select (group_code, group_name, variant_name, variant_color, weight_kg) on public.products to anon, authenticated;

alter table public.seller_settings add column if not exists shipping_free_from numeric(12,2) not null default 30000;
alter table public.orders
  add column if not exists shipping_net numeric(12,2) not null default 0,
  add column if not exists shipping_vat numeric(12,2) not null default 0,
  add column if not exists weight_kg numeric(10,2) not null default 0;

-- Ceník dopravy 2025 (bez DPH): balík do 30 kg 170 Kč; paleta do 500 kg 1000, do 700 kg 1200, do 1000 kg 1450 (každá další tuna další paleta).
create or replace function public.shipping_price(p_net numeric, p_weight numeric)
returns numeric language sql stable security definer set search_path = '' as $$
  select case
    when p_net >= coalesce((select shipping_free_from from public.seller_settings where id = 1), 30000) then 0
    when coalesce(p_weight, 0) <= 30 then 170
    when p_weight <= 500 then 1000
    when p_weight <= 700 then 1200
    when p_weight <= 1000 then 1450
    else 1450 * ceil(p_weight / 1000.0)
  end::numeric;
$$;
grant execute on function public.shipping_price(numeric, numeric) to anon, authenticated;

create or replace function public.recalc_order(p_order uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_net numeric; v_vat numeric; v_w numeric; v_ship numeric; v_vat_payer boolean;
begin
  select vat_payer into v_vat_payer from public.seller_settings where id = 1;
  select coalesce(sum(coalesce(i.unit_price, 0) * i.qty), 0),
         coalesce(sum(round(coalesce(i.unit_price, 0) * i.qty * i.vat_rate / 100, 2)), 0),
         coalesce(sum(coalesce(p.weight_kg, 0) * i.qty), 0)
    into v_net, v_vat, v_w
    from public.order_items i left join public.products p on p.id = i.product_id
   where i.order_id = p_order;
  v_ship := public.shipping_price(v_net, v_w);
  update public.orders set
    weight_kg = v_w,
    shipping_net = v_ship,
    shipping_vat = case when v_vat_payer then round(v_ship * 0.21, 2) else 0 end,
    total_net = v_net + v_ship,
    total_vat = v_vat + case when v_vat_payer then round(v_ship * 0.21, 2) else 0 end,
    total_gross = v_net + v_ship + v_vat + case when v_vat_payer then round(v_ship * 0.21, 2) else 0 end
  where id = p_order;
end $$;
revoke execute on function public.recalc_order(uuid) from public, anon, authenticated;

create or replace function public.submit_order(p_items jsonb, p_note text default null, p_kind text default 'order', p_shipping_address text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare v_company uuid; v_order uuid; v_number text; r record; v_price numeric;
        v_vat_payer boolean; v_method text;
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
  end loop;

  if not exists (select 1 from public.order_items where order_id = v_order) then
    raise exception 'Žádný z produktů nebyl nalezen.';
  end if;
  perform public.recalc_order(v_order);

  if p_kind = 'order' and v_method = 'proforma' and not exists (select 1 from public.order_items where order_id = v_order and unit_price is null) then
    perform public.issue_proforma_internal(v_order);
  end if;
  return v_number;
end $$;
