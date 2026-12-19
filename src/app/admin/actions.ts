"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function admin() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  if (!data) throw new Error("Jen pro správce.");
  return supabase;
}

export async function setOrderStatus(formData: FormData) {
  const supabase = await admin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const tracking = String(formData.get("tracking") ?? "").trim() || null;
  const { error } = await supabase.rpc("set_order_status", { p_order: id, p_status: status, p_tracking: tracking });
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
  revalidatePath(`/ucet/${formData.get("number")}`);
}

export async function issueProforma(formData: FormData) {
  const supabase = await admin();
  const { error } = await supabase.rpc("issue_proforma", { p_order: String(formData.get("id")) });
  if (error) throw new Error(error.message);
  revalidatePath(`/ucet/${formData.get("number")}`);
  revalidatePath("/admin");
}

export async function updateCompany(formData: FormData) {
  const supabase = await admin();
  const { error } = await supabase
    .from("companies")
    .update({
      approved: formData.get("approved") === "on",
      payment_method: formData.get("payment_method") === "invoice" ? "invoice" : "proforma",
      payment_terms_days: Number(formData.get("payment_terms_days") || 14),
      price_list_id: String(formData.get("price_list_id") || "") || null,
    })
    .eq("id", String(formData.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}

export async function setItemPrice(formData: FormData) {
  const supabase = await admin();
  const price = Number(String(formData.get("price") ?? "").replace(",", "."));
  if (!Number.isFinite(price) || price < 0) throw new Error("Neplatná cena.");
  const { error } = await supabase.rpc("set_item_price", { p_item: String(formData.get("item")), p_price: price });
  if (error) throw new Error(error.message);
  revalidatePath(`/ucet/${formData.get("number")}`);
}
