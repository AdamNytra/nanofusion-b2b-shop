// Import produktů z CSV (oddělovač ; nebo ,) do Supabase.
// Použití: SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/import-products.mjs produkty.csv
// Sloupce: code;name;category_slug;surfaces;unit;pack_size;base_price;vat_rate;lead_time;supplier;supplier_code;description
// surfaces: strechy|fasady|dlazby oddělené svislítkem, např. "strechy|fasady"
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const file = process.argv[2];
if (!file) throw new Error("Zadejte cestu k CSV.");
const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("Chybí SUPABASE_URL nebo SUPABASE_SECRET_KEY.");
const supabase = createClient(url, key, { auth: { persistSession: false } });

const text = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
const sep = text.split("\n")[0].includes(";") ? ";" : ",";
function parseLine(line) {
  const out = []; let cur = ""; let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur); return out.map((s) => s.trim());
}
const [header, ...rows] = text.split(/\r?\n/).filter((l) => l.trim()).map(parseLine);
const { data: cats, error: ce } = await supabase.from("categories").select("id, slug");
if (ce) throw ce;
const catId = new Map(cats.map((c) => [c.slug, c.id]));
const num = (v) => (v ? Number(String(v).replace(/\s/g, "").replace(",", ".")) : null);

const records = rows.map((r, n) => {
  const o = Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""]));
  const category_id = catId.get(o.category_slug);
  if (!category_id) throw new Error(`Řádek ${n + 2}: neznámá kategorie "${o.category_slug}"`);
  return {
    code: o.code.toUpperCase(), name: o.name, category_id,
    surfaces: o.surfaces ? o.surfaces.split("|").map((s) => s.trim()).filter(Boolean) : [],
    unit: o.unit || "ks", pack_size: o.pack_size || null, base_price: num(o.base_price),
    vat_rate: num(o.vat_rate) ?? 21, lead_time: o.lead_time || null, supplier: o.supplier || null,
    supplier_code: o.supplier_code || null, description: o.description || null, updated_at: new Date().toISOString(),
  };
});
const { error } = await supabase.from("products").upsert(records, { onConflict: "code" });
if (error) throw error;
console.log(`Importováno ${records.length} produktů.`);
