"use server";

import { createClient } from "@/lib/supabase/server";

export async function findProductByCode(code: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("code, name, unit")
    .eq("code", code.trim().toUpperCase().slice(0, 64))
    .eq("active", true)
    .maybeSingle();
  return data;
}
