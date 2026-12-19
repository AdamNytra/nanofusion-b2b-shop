import Link from "next/link";
import { getViewer } from "@/lib/supabase/server";
import { CartButton } from "@/components/cart";
import { signOut } from "@/app/prihlaseni/actions";

export default async function Header() {
  const viewer = await getViewer();
  return (
    <header className="no-print bg-ink text-white">
      <div className="mx-auto max-w-[1360px] px-6 py-4 flex flex-wrap items-center gap-5">
        <Link href="/" className="flex items-center gap-3 shrink-0" aria-label="NANOfusion B2B – úvod">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-wide-negative.svg" alt="NANOfusion – čištění, impregnace, nátěry" className="h-12 w-auto" />
          <span className="font-sans font-extrabold text-[11px] text-ink bg-orange rounded-full px-2 py-0.5 tracking-widest">B2B</span>
        </Link>
        <form action="/" className="flex-1 min-w-[260px]">
          <label className="flex items-center gap-2 bg-body rounded-full px-4 h-11">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C9CACC" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <span className="sr-only">Hledat v katalogu</span>
            <input name="q" type="search" placeholder="Hledat produkt, kód nebo použití…" className="flex-1 bg-transparent outline-none text-white text-[15px]" />
          </label>
        </form>
        <nav className="flex items-center gap-3 flex-wrap">
          {viewer.isAdmin && (
            <Link href="/admin" className="h-11 px-4 rounded-full border border-muted inline-flex items-center font-bold text-sm">
              Správa
            </Link>
          )}
          {viewer.userId ? (
            <>
              <Link href="/ucet" className="h-11 px-4 rounded-full border border-muted inline-flex items-center font-bold text-sm">
                {viewer.companyName ?? "Můj účet"}
              </Link>
              <form action={signOut}>
                <button className="h-11 px-3 text-sm text-ondark-muted hover:text-white">Odhlásit</button>
              </form>
            </>
          ) : (
            <Link href="/prihlaseni" className="h-11 px-4 rounded-full border border-muted inline-flex items-center font-bold text-sm">
              Přihlášení pro firmy
            </Link>
          )}
          <CartButton />
        </nav>
      </div>
      <div className="h-1.5 bg-orange" />
    </header>
  );
}
