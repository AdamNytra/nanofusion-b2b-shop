"use server";

import { createClient } from "@/lib/supabase/server";

export async function submitOrder(input: {
  items: { code: string; qty: number }[];
  note: string;
  shippingAddress: string;
  kind: "order" | "quote";
}): Promise<{ number?: string; error?: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Pro odeslání se přihlaste." };
  const items = input.items
    .filter((i) => Number.isInteger(i.qty) && i.qty > 0 && i.qty < 100000)
    .slice(0, 200)
    .map((i) => ({ code: String(i.code).slice(0, 64), qty: i.qty }));
  const { data, error } = await supabase.rpc("submit_order", {
    p_items: items,
    p_note: input.note || null,
    p_kind: input.kind === "quote" ? "quote" : "order",
    p_shipping_address: input.shippingAddress || null,
  });
  if (error) return { error: error.message };
  return { number: data as string };
}
