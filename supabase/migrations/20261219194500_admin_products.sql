-- Správce potřebuje číst i interní sloupce produktů (cena, dodavatel), které běžní uživatelé nevidí.
create or replace function public.admin_products()
returns setof public.products
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Jen pro správce.'; end if;
  return query select * from public.products order by name;
end $$;
revoke execute on function public.admin_products() from public, anon;
grant execute on function public.admin_products() to authenticated;
