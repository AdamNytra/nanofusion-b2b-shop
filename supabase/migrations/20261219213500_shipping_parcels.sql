-- Doprava: když se vše vejde do balíků (každá položka do 30 kg), počítá se levnější z varianty balíky (170 Kč/30 kg) a paleta.
create or replace function public.shipping_price(p_net numeric, p_weight numeric, p_max_item numeric default 0)
returns numeric language sql stable security definer set search_path = '' as $$
  with pal as (
    select case
      when coalesce(p_weight, 0) <= 500 then 1000
      when p_weight <= 700 then 1200
      when p_weight <= 1000 then 1450
      else 1450 * ceil(p_weight / 1000.0)
    end::numeric as price
  )
  select case
    when p_net >= coalesce((select shipping_free_from from public.seller_settings where id = 1), 30000) then 0
    when coalesce(p_weight, 0) <= 30 then 170
    when coalesce(p_max_item, 0) <= 30 then least(170 * ceil(p_weight / 30.0), (select price from pal))
    else (select price from pal)
  end::numeric;
$$;
grant execute on function public.shipping_price(numeric, numeric, numeric) to anon, authenticated;

create or replace function public.recalc_order(p_order uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_net numeric; v_vat numeric; v_w numeric; v_max numeric; v_ship numeric; v_vat_payer boolean;
begin
  select vat_payer into v_vat_payer from public.seller_settings where id = 1;
  select coalesce(sum(coalesce(i.unit_price, 0) * i.qty), 0),
         coalesce(sum(round(coalesce(i.unit_price, 0) * i.qty * i.vat_rate / 100, 2)), 0),
         coalesce(sum(coalesce(p.weight_kg, 0) * i.qty), 0),
         coalesce(max(p.weight_kg), 0)
    into v_net, v_vat, v_w, v_max
    from public.order_items i left join public.products p on p.id = i.product_id
   where i.order_id = p_order;
  v_ship := public.shipping_price(v_net, v_w, v_max);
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
