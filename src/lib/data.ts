import { createClient } from "@/lib/supabase/server";
import { PRODUCT_COLUMNS, type Category, type Product } from "@/lib/catalog";

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, slug, name, sort, image_url, description, parent_id").order("sort");
  return data ?? [];
}

export async function getProducts(opts: { categoryIds?: string[]; surface?: string; q?: string } = {}): Promise<Product[]> {
  const supabase = await createClient();
  let query = supabase.from("products").select(PRODUCT_COLUMNS).eq("active", true).order("name");
  if (opts.categoryIds?.length) {
    const ids = opts.categoryIds.join(",");
    query = query.or(`category_id.in.(${ids}),extra_category_ids.ov.{${ids}}`);
  }
  if (opts.surface) query = query.contains("surfaces", [opts.surface]);
  const q = (opts.q ?? "").replace(/[%,()]/g, " ").trim();
  // dvě .or() podmínky nejdou spojit v jednom dotazu → při kategorii hledáme až v paměti
  if (q && !opts.categoryIds?.length) query = query.or(`name.ilike.%${q}%,code.ilike.%${q}%,description.ilike.%${q}%`);
  const { data } = await query;
  let rows = (data ?? []) as Product[];
  if (q && opts.categoryIds?.length) {
    const n = q.toLowerCase();
    rows = rows.filter((p) => [p.name, p.code, p.description ?? ""].some((t) => t.toLowerCase().includes(n)));
  }
  return rows;
}

// Ceny pro přihlášenou schválenou firmu; jinak prázdná mapa
export async function getPrices(): Promise<Map<string, number | null>> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("catalog_prices");
  return new Map((data ?? []).map((r: { product_id: string; price: number | null }) => [r.product_id, r.price]));
}

export type SiteSettings = {
  logo_url: string | null;
  hero_image_url: string | null;
  surface_strechy_image_url: string | null;
  surface_fasady_image_url: string | null;
  surface_dlazby_image_url: string | null;
};

export async function getSiteSettings(): Promise<SiteSettings | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return data as SiteSettings | null;
}
