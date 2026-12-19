import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import QuickOrder from "@/components/QuickOrder";
import { getCategories, getPrices, getProducts } from "@/lib/data";
import { getViewer } from "@/lib/supabase/server";
import { SURFACES } from "@/lib/catalog";

type SP = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CatalogPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const kat = one(sp.kat);
  const pouziti = one(sp.pouziti);
  const q = one(sp.q);

  const [categories, viewer] = await Promise.all([getCategories(), getViewer()]);
  const current = categories.find((c) => c.slug === kat);
  const surface = SURFACES.find((s) => s.id === pouziti)?.id;
  const [products, prices] = await Promise.all([
    getProducts({ categoryId: current?.id, surface, q }),
    viewer.approved || viewer.isAdmin ? getPrices() : Promise.resolve(new Map<string, number | null>()),
  ]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const href = (next: { kat?: string; pouziti?: string }) => {
    const p = new URLSearchParams();
    const k = next.kat ?? kat;
    const u = next.pouziti ?? pouziti;
    if (k) p.set("kat", k);
    if (u) p.set("pouziti", u);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/?${s}` : "/";
  };
  const showPrices = viewer.approved || viewer.isAdmin;

  return (
    <>
      <section className="mx-auto max-w-[1360px] px-6 pt-10 pb-2 flex flex-wrap gap-8 items-end justify-between">
        <div className="flex-[1_1_520px]">
          <h1 className="h-display text-5xl md:text-6xl">
            Technika a chemie na <span className="underline-orange">střechy, fasády a dlažby</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted max-w-[640px]">
            Velkoobchod pro firmy, které čistí a chrání povrchy. Vysokotlaké čističe, čerpadla, nanášení chemie, impregnace,
            barvy na střechy a příslušenství.
          </p>
          {viewer.userId && !viewer.approved && !viewer.isAdmin && (
            <p className="mt-4 bg-card rounded-2xl p-4 text-sm font-bold text-ink">
              Váš firemní účet čeká na schválení. Ceny a objednávky se zpřístupní, jakmile ho ověříme.
            </p>
          )}
        </div>
        <div className="flex-[0_1_440px] w-full">
          <QuickOrder />
        </div>
      </section>

      <section className="mx-auto max-w-[1360px] px-6 py-4 grid gap-3 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        {["Ceny podle vaší smlouvy, bez DPH", "Proforma faktura ke každé objednávce", "Bezpečnostní a technické listy ke stažení", "Poradíme s technologií: +420 774 509 409"].map((t) => (
          <div key={t} className="bg-card rounded-2xl px-4 py-3.5 flex gap-2.5 items-center text-sm font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-orange flex-none" />
            {t}
          </div>
        ))}
      </section>

      <div className="mx-auto max-w-[1360px] px-6 pt-4 pb-12 flex flex-wrap gap-7 items-start">
        <nav aria-label="Kategorie" className="flex-[1_1_250px] max-w-[300px] flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <div className="h-display text-xl mb-1.5">Kategorie</div>
            {[{ slug: "", name: "Vše" }, ...categories].map((c) => {
              const on = c.slug === (current?.slug ?? "");
              return (
                <Link key={c.slug || "all"} href={href({ kat: c.slug })}
                  className={`flex items-center min-h-11 px-3.5 rounded-xl text-[15px] font-bold ${on ? "bg-ink text-white" : "text-ink hover:bg-white"}`}
                  aria-current={on ? "page" : undefined}>
                  {c.name}
                </Link>
              );
            })}
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-display text-xl">Použití</div>
            <div className="flex flex-wrap gap-2">
              {[{ id: "", label: "Vše" }, ...SURFACES].map((s) => {
                const on = s.id === (surface ?? "");
                return (
                  <Link key={s.id || "all"} href={href({ pouziti: s.id })}
                    className={`h-10 px-3.5 rounded-full text-sm font-bold border inline-flex items-center ${on ? "bg-ink text-white border-ink" : "bg-white text-ink border-[#C9CACC]"}`}>
                    {s.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-4">
          <div className="flex justify-between items-baseline flex-wrap gap-2">
            <h2 className="h-display text-[34px]">{q ? `Hledání: ${q}` : current?.name ?? "Celý katalog"}</h2>
            <span className="text-sm text-muted">{products.length} produktů</span>
          </div>
          {products.length === 0 ? (
            <p className="bg-card rounded-2xl p-6 text-muted">Zatím tu nic není. Zkuste jinou kategorii nebo nám zavolejte.</p>
          ) : (
            <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
              {products.map((p) => (
                <ProductCard key={p.id} p={p} categoryName={catName.get(p.category_id) ?? ""} price={prices.get(p.id)} showPrices={showPrices} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
