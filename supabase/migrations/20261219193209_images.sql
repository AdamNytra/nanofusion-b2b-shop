-- Obrázky: úložiště, fotky kategorií a obsah webu (úvodní fotka, logo, dlaždice povrchů)

alter table public.categories add column if not exists image_url text;
alter table public.categories add column if not exists description text;

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  logo_url text,
  hero_image_url text,
  surface_strechy_image_url text,
  surface_fasady_image_url text,
  surface_dlazby_image_url text,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1);
alter table public.site_settings enable row level security;
create policy "site public" on public.site_settings for select using (true);
create policy "admin write site" on public.site_settings for all using ((select public.is_admin())) with check ((select public.is_admin()));

-- Veřejný bucket na obrázky; nahrávat smí jen správce
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 10485760, array['image/jpeg','image/png','image/webp','image/svg+xml','image/avif'])
on conflict (id) do nothing;

create policy "images admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (select public.is_admin()));
create policy "images admin update" on storage.objects for update to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
create policy "images admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
