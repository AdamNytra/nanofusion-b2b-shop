import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Volání ze Server Componenty: cookies obnoví proxy.
          }
        },
      },
    },
  );
}

export type Viewer = {
  userId: string | null;
  email: string | null;
  companyName: string | null;
  approved: boolean;
  isAdmin: boolean;
};

export async function getViewer(): Promise<Viewer> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return { userId: null, email: null, companyName: null, approved: false, isAdmin: false };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, companies(name, approved)")
    .eq("id", user.id)
    .maybeSingle();
  const company = (profile?.companies ?? null) as { name: string; approved: boolean } | null;
  return {
    userId: user.id,
    email: user.email ?? null,
    companyName: company?.name ?? null,
    approved: Boolean(company?.approved),
    isAdmin: profile?.role === "admin",
  };
}
