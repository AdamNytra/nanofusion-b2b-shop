"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const MAX = 10 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg", "image/avif": "avif" };

async function admin() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  if (!data) throw new Error("Jen pro správce.");
  return supabase;
}

// Nahraje obrázek do úložiště a vrátí veřejnou adresu (nebo null, když soubor chybí)
async function upload(supabase: Awaited<ReturnType<typeof admin>>, file: FormDataEntryValue | null, folder: string) {
  if (!(file instanceof File) || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Podporované formáty: JPG, PNG, WebP, SVG, AVIF.");
  if (file.size > MAX) throw new Error("Obrázek může mít nejvýš 10 MB.");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("images").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from("images").getPublicUrl(path).data.publicUrl;
}

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(/\s/g, "").replace(",", ".");
  return s === "" ? null : Number(s);
};
const str = (v: FormDataEntryValue | null) => String(v ?? "").trim() || null;

export async function saveProduct(formData: FormData) {
  const supabase = await admin();
  const id = str(formData.get("id"));
  const image = await upload(supabase, formData.get("image"), "products");
  const row: Record<string, unknown> = {
    code: String(formData.get("code") ?? "").trim().toUpperCase(),
    name: String(formData.get("name") ?? "").trim(),
    category_id: String(formData.get("category_id")),
    surfaces: formData.getAll("surfaces").map(String),
    unit: str(formData.get("unit")) ?? "ks",
    pack_size: str(formData.get("pack_size")),
    base_price: num(formData.get("base_price")),
    vat_rate: num(formData.get("vat_rate")) ?? 21,
    lead_time: str(formData.get("lead_time")),
    supplier: str(formData.get("supplier")),
    supplier_code: str(formData.get("supplier_code")),
    description: str(formData.get("description")),
    purchase_price: num(formData.get("purchase_price")),
    params: String(formData.get("params") ?? "").split("\n").map((l) => {
      const i = l.indexOf(":");
      return i > 0 ? { k: l.slice(0, i).trim(), v: l.slice(i + 1).trim() } : null;
    }).filter((x): x is { k: string; v: string } => Boolean(x && x.k && x.v)),
    sds_url: str(formData.get("sds_url")),
    tds_url: str(formData.get("tds_url")),
    active: formData.get("active") === "on",
    updated_at: new Date().toISOString(),
  };
  if (!row.code || !row.name) throw new Error("Kód a název jsou povinné.");
  if (image) row.image_url = image;
  if (formData.get("remove_image") === "on") row.image_url = null;
  const { error } = id
    ? await supabase.from("products").update(row).eq("id", id)
    : await supabase.from("products").insert(row);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/produkty");
  revalidatePath("/");
}

export async function saveSiteImage(formData: FormData) {
  const supabase = await admin();
  const field = String(formData.get("field"));
  const allowed = ["hero_image_url", "surface_strechy_image_url", "surface_fasady_image_url", "surface_dlazby_image_url", "logo_url"];
  if (!allowed.includes(field)) throw new Error("Neplatné pole.");
  const url = formData.get("remove") === "on" ? null : await upload(supabase, formData.get("image"), "site");
  if (url === null && formData.get("remove") !== "on") return;
  const { error } = await supabase.from("site_settings").update({ [field]: url, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) throw new Error(error.message);
  revalidatePath("/");
  revalidatePath("/admin/obsah");
}

export async function saveCategoryImage(formData: FormData) {
  const supabase = await admin();
  const id = String(formData.get("id"));
  const url = formData.get("remove") === "on" ? null : await upload(supabase, formData.get("image"), "categories");
  if (url === null && formData.get("remove") !== "on") return;
  const { error } = await supabase.from("categories").update({ image_url: url }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/");
  revalidatePath("/admin/obsah");
}
