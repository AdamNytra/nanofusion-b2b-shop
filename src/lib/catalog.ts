export const SURFACES = [
  { id: "strechy", label: "Střechy" },
  { id: "fasady", label: "Fasády" },
  { id: "dlazby", label: "Dlažby" },
] as const;

export const surfaceLabel = (id: string) => SURFACES.find((s) => s.id === id)?.label ?? id;

export type Category = { id: string; slug: string; name: string; sort: number; image_url: string | null; description: string | null };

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
};

export const PRODUCT_COLUMNS =
  "id, code, name, description, category_id, surfaces, unit, pack_size, vat_rate, lead_time, image_url, sds_url, tds_url, params";

const czk = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 2 });
export const formatPrice = (v: number | null | undefined) => (v == null ? null : czk.format(Number(v)));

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
