"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string } | undefined;

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return { error: "Přihlášení se nepovedlo. Zkontrolujte e-mail a heslo." };
  redirect("/");
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const ico = get("ico").replace(/\s/g, "");
  if (!/^\d{8}$/.test(ico)) return { error: "IČO musí mít 8 číslic." };
  if (get("password").length < 8) return { error: "Heslo musí mít aspoň 8 znaků." };
  const supabase = await createClient();
  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const { error } = await supabase.auth.signUp({
    email: get("email"),
    password: get("password"),
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        company_name: get("company_name"),
        ico,
        dic: get("dic") || null,
        city: get("city") || null,
        full_name: get("full_name"),
        phone: get("phone"),
      },
    },
  });
  if (error) return { error: "Registrace se nepovedla: " + error.message };
  return { ok: "Děkujeme. Potvrďte e-mail z odkazu, který jsme vám poslali. Firemní účet pak ověříme a zpřístupníme ceny." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
