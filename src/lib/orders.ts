import { createClient } from "@/lib/supabase/server";

export type OrderItem = { id: string; code: string; name: string; qty: number; unit: string; unit_price: number | null; vat_rate: number };
export type Order = {
  id: string; number: string; kind: "order" | "quote"; status: string; note: string | null; shipping_address: string | null;
  total_net: number; total_vat: number; total_gross: number; shipping_net: number; shipping_vat: number; weight_kg: number; created_at: string;
  proforma_number: string | null; proforma_issued_at: string | null; proforma_due_date: string | null; variable_symbol: string | null;
  paid_at: string | null; supplier_ordered_at: string | null; shipped_at: string | null; tracking_number: string | null;
  payment_method: "proforma" | "invoice"; invoice_number: string | null; invoice_due_date: string | null;
  companies: { name: string; ico: string; dic: string | null; street: string | null; city: string | null; zip: string | null } | null;
  order_items: OrderItem[];
};

export type Seller = {
  name: string; ico: string | null; dic: string | null; vat_payer: boolean; street: string | null; city: string | null; zip: string | null;
  bank_account: string | null; iban: string | null; email: string | null; phone: string | null; web: string | null;
};

export async function getOrder(number: string): Promise<Order | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("*, companies(name, ico, dic, street, city, zip), order_items(*)")
    .eq("number", number)
    .maybeSingle();
  return data as Order | null;
}

export async function getSeller(): Promise<Seller | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("seller_settings").select("*").eq("id", 1).maybeSingle();
  return data as Seller | null;
}

export const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("cs-CZ") : "");
