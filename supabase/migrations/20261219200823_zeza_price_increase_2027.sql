-- Zdražení Zeza Trade o 7 % k 1. 1. 2027 (00:05 SEČ = 31. 12. 23:05 UTC). Úloha se po provedení sama odstraní.
create extension if not exists pg_cron;
create or replace function public.zeza_price_increase_2027()
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.products
     set base_price = round(base_price * 1.07, 2),
         purchase_price = round(purchase_price * 1.07, 2),
         updated_at = now()
   where supplier = 'Zeza Trade';
  perform cron.unschedule('zeza-zdrazeni-2027');
end $$;
revoke execute on function public.zeza_price_increase_2027() from public, anon, authenticated;
select cron.schedule('zeza-zdrazeni-2027', '5 23 31 12 *', 'select public.zeza_price_increase_2027()');
