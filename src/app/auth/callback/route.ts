import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Odkaz z potvrzovacího e-mailu: vymění kód za přihlášení a přesměruje do obchodu.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/ucet`);
  }
  return NextResponse.redirect(`${origin}/prihlaseni?chyba=odkaz`);
}
