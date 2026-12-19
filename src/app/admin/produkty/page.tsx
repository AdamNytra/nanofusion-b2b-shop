import { redirect } from "next/navigation";
import AdminNav from "@/components/AdminNav";
import Pic from "@/components/Pic";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import { SURFACES, type Category } from "@/lib/catalog";
import { saveProduct } from "../content-actions";

type AdminProduct = {
  id: string; code: string; name: string; description: string | null; category_id: string; surfaces: string[];
  unit: string; pack_size: string | null; base_price: number | null; vat_rate: number; lead_time: string | null;
  supplier: string | null; supplier_code: string | null; purchase_price: number | null; params: { k: string; v: string }[]; image_url: string | null; sds_url: string | null; tds_url: string | null; active: boolean;
};

function ProductForm({ p, categories }: { p?: AdminProduct; categories: Category[] }) {
  const f = (name: string, label: string, value: string | number | null | undefined, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="flex flex-col gap-1"><span className="label">{label}</span>
      <input name={name} defaultValue={value ?? ""} className="input" {...props} /></label>
  );
  const cat = categories.find((c) => c.id === p?.category_id);
  return (
    <form action={saveProduct} className="bg-card rounded-[22px] p-5 grid gap-4 md:grid-cols-[180px_1fr]">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="flex flex-col gap-2">
        <Pic src={p?.image_url} kind={cat?.slug ?? ""} alt={p?.name ?? "Nový produkt"} className="w-full aspect-[4/3] rounded-xl" />
        <label className="flex flex-col gap-1"><span className="label">Fotka</span>
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/svg+xml,image/avif" className="text-sm" /></label>
        {p?.image_url && <label className="text-sm flex gap-2 items-center"><input type="checkbox" name="remove_image" /> Odebrat fotku</label>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {f("code", "Kód", p?.code, { required: true })}
        <div className="sm:col-span-1 lg:col-span-3">{f("name", "Název", p?.name, { required: true })}</div>
        <label className="flex flex-col gap-1"><span className="label">Kategorie</span>
          <select name="category_id" defaultValue={p?.category_id ?? categories[0]?.id} className="input">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.parent_id ? `${categories.find((x) => x.id === c.parent_id)?.name ?? ""} › ${c.name}` : c.name}</option>)}
          </select></label>
        {f("base_price", "Základní cena bez DPH (Kč)", p?.base_price, { inputMode: "decimal" })}
        {f("unit", "Jednotka", p?.unit ?? "ks")}
        {f("pack_size", "Balení", p?.pack_size)}
        {f("vat_rate", "DPH %", p?.vat_rate ?? 21, { inputMode: "decimal" })}
        {f("lead_time", "Dodací lhůta", p?.lead_time, { placeholder: "např. 5–7 pracovních dnů" })}
        {f("supplier", "Dodavatel (interní)", p?.supplier)}
        {f("supplier_code", "Kód u dodavatele (interní)", p?.supplier_code)}
        {f("purchase_price", "Nákupní cena bez DPH (interní)", p?.purchase_price, { inputMode: "decimal" })}
        <fieldset className="flex flex-col gap-1 sm:col-span-2"><legend className="label">Použití</legend>
          <div className="flex gap-4 min-h-11 items-center">
            {SURFACES.map((s) => (
              <label key={s.id} className="flex gap-2 items-center text-sm font-bold">
                <input type="checkbox" name="surfaces" value={s.id} defaultChecked={p?.surfaces.includes(s.id)} className="w-5 h-5" /> {s.label}
              </label>
            ))}
          </div></fieldset>
        {f("sds_url", "Odkaz na bezpečnostní list", p?.sds_url, { type: "url" })}
        {f("tds_url", "Odkaz na technický list", p?.tds_url, { type: "url" })}
        <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-4"><span className="label">Popis</span>
          <textarea name="description" defaultValue={p?.description ?? ""} rows={3} className="input py-2" /></label>
        <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-4"><span className="label">Technické parametry (každý na řádek ve tvaru „Název: hodnota“)</span>
          <textarea name="params" defaultValue={(p?.params ?? []).map((r) => `${r.k}: ${r.v}`).join("\n")} rows={5} className="input py-2 font-mono text-sm" placeholder={"Pracovní tlak: 30–220 bar\nPrůtok: 720 l/h"} /></label>
        <div className="flex flex-wrap gap-4 items-center sm:col-span-2 lg:col-span-4">
          <label className="flex gap-2 items-center font-bold text-sm"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="w-5 h-5" /> Zobrazit v katalogu</label>
          <button className="btn ml-auto">{p ? "Uložit" : "Přidat produkt"}</button>
        </div>
      </div>
    </form>
  );
}

export default async function AdminProducts() {
  const viewer = await getViewer();
  if (!viewer.isAdmin) redirect("/");
  const supabase = await createClient();
  const [{ data }, categories] = await Promise.all([supabase.rpc("admin_products"), getCategories()]);
  const products = (data ?? []) as AdminProduct[];
  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <h1 className="h-display text-5xl">Produkty</h1>
        <AdminNav current="/admin/produkty" />
        <p className="text-muted text-sm">Hromadně můžete produkty nahrát z ceníku (CSV), jednotlivé přidáte a upravíte tady. Bez fotky se zobrazí ilustrační obrázek kategorie.</p>
      </div>
      <details className="bg-white rounded-[22px] p-1" open={products.length === 0}>
        <summary className="cursor-pointer p-4 font-extrabold text-ink">+ Nový produkt</summary>
        <ProductForm categories={categories} />
      </details>
      <h2 className="h-display text-3xl">{products.length} produktů</h2>
      <div className="flex flex-col gap-3">
        {products.map((p) => (
          <details key={p.id} className="bg-white rounded-[22px] p-1">
            <summary className="cursor-pointer p-4 flex gap-3 items-center">
              <span className="font-extrabold text-muted text-xs w-28">{p.code}</span>
              <span className="font-bold text-ink flex-1">{p.name}</span>
              {!p.active && <span className="text-xs font-bold text-muted">skryto</span>}
              {!p.image_url && <span className="text-xs font-bold text-muted">bez fotky</span>}
            </summary>
            <ProductForm p={p} categories={categories} />
          </details>
        ))}
      </div>
    </div>
  );
}
