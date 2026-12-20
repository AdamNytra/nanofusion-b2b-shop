export const SURFACES = [
  { id: "strechy", label: "Střechy" },
  { id: "fasady", label: "Fasády" },
  { id: "dlazby", label: "Dlažby" },
] as const;

export const surfaceLabel = (id: string) => SURFACES.find((s) => s.id === id)?.label ?? id;

export type Category = { id: string; slug: string; name: string; sort: number; image_url: string | null; description: string | null; parent_id: string | null };

export type Product = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category_id: string;
  surfaces: string[];
  unit: string;
  pack_size: string | null;
  params: { k: string; v: string }[];
  vat_rate: number;
  lead_time: string | null;
  image_url: string | null;
  sds_url: string | null;
  tds_url: string | null;
  group_code: string | null;
  group_name: string | null;
  variant_name: string | null;
  variant_color: string | null;
  weight_kg: number | null;
  system_step: "cisteni" | "podklad" | "barva" | "prisada" | null;
  prep_text: string | null;
  gallery?: string[];
  kind?: string | null;
  application_text: string | null;
};

/** Položka katalogu: samostatný produkt, nebo skupina odstínů (varianty se stejným group_code). */
export type CatalogItem = { key: string; name: string; first: Product; variants: Product[] };

export function groupProducts(products: Product[]): CatalogItem[] {
  const out: CatalogItem[] = [];
  const byGroup = new Map<string, CatalogItem>();
  for (const p of products) {
    if (!p.group_code) { out.push({ key: p.id, name: p.name, first: p, variants: [p] }); continue; }
    const hit = byGroup.get(p.group_code);
    if (hit) { hit.variants.push(p); continue; }
    const item = { key: p.group_code, name: p.group_name ?? p.name, first: p, variants: [p] };
    byGroup.set(p.group_code, item);
    out.push(item);
  }
  return out;
}

/** Text parametru „Vhodné na“ (na jaké krytiny / povrchy je produkt). */
export const suitableFor = (p: Pick<Product, "params">) => p.params?.find((x) => /^vhodn/i.test(x.k))?.v ?? null;

/** Číslo kroku z názvu („2. Barvy“ → 2). */
export const stepNo = (title: string) => title.match(/^(\d+)\./)?.[1] ?? "";
export const stepLabel = (title: string) => title.replace(/^\d+\.\s*/, "");

/** Kroky nátěrového systému pro členění podkategorie. Plechové střechy mají jiný název prvního kroku. */
export function systemSteps(catSlug: string) {
  if (/graffiti/.test(catSlug)) {
    return [
      { id: "cisteni", title: "1. Odstranění graffiti", note: "Stará graffiti a tagy pryč, povrch čistý a suchý. IG 123 i z ploch chráněných ochranou IG." },
      { id: "barva", title: "2. Ochrana proti graffiti", note: "Semipermanentní (5+ odstranění), permanentní (20+) a termo ochrany." },
    ] as const;
  }
  const metal = /plech/.test(catSlug);
  return [
    { id: "cisteni", title: "0. Čištění střechy", note: "Před nátěrem musí být krytina čistá, bez mechu a řas, a suchá." },
    { id: "podklad", title: metal ? "1. Příprava podkladu a antikorozní základ" : "1. Penetrace a základní nátěry",
      note: metal ? "Odrezovač na zkorodovaná místa, pak antikorozní základ na kov." : "Na savé nebo problematické krytiny před vrchní barvou." },
    { id: "barva", title: "2. Barvy (vrchní nátěr)", note: "U každé barvy je uvedeno, na jaké krytiny se hodí." },
    { id: "prisada", title: "3. Přísady a doplňky", note: "Přidávají se do barvy nebo na hotový nátěr." },
  ] as const;
}

/** Členění příslušenství podle druhu (products.kind), v pořadí jak se s myčkou pracuje. */
export const ACCESSORY_KINDS = [
  { id: "pistole", title: "Pistole", note: "" },
  { id: "nastavce", title: "Nástavce", note: "" },
  { id: "trysky", title: "Trysky a kryty trysek", note: "" },
  { id: "hadice", title: "Hadice", note: "" },
  { id: "spojky", title: "Spojky a redukce", note: "" },
] as const;
export const kindRank = (k: string | null | undefined) => {
  const i = ACCESSORY_KINDS.findIndex((x) => x.id === k);
  return i < 0 ? ACCESSORY_KINDS.length : i;
};

export const PRODUCT_COLUMNS =
  "id, code, name, description, category_id, surfaces, unit, pack_size, vat_rate, lead_time, image_url, sds_url, tds_url, params, group_code, group_name, variant_name, variant_color, weight_kg, system_step, prep_text, application_text, gallery, kind";

const czk = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 2 });
export const formatPrice = (v: number | null | undefined) => (v == null ? null : czk.format(Number(v)));
// cena s DPH k zobrazení pod cenou bez DPH
export const formatVat = (v: number | null | undefined, rate: number | string) =>
  v == null ? null : `${czk.format(Math.round(Number(v) * (1 + Number(rate) / 100) * 100) / 100)} s DPH`;

export const ORDER_STATUS: Record<string, string> = {
  submitted: "Přijatá",
  proforma_issued: "Proforma vystavena",
  paid: "Zaplaceno",
  ordered_from_supplier: "Objednáno u dodavatele",
  shipped: "Odesláno",
  invoiced: "Vyfakturováno",
  done: "Dokončeno",
  cancelled: "Zrušeno",
};

// Pořadí kroků pro zobrazení průběhu
export const STATUS_FLOW_PROFORMA = ["submitted", "proforma_issued", "paid", "ordered_from_supplier", "shipped"];
export const STATUS_FLOW_INVOICE = ["submitted", "ordered_from_supplier", "shipped", "invoiced"];
