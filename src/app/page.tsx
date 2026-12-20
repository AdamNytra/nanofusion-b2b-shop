import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import ProductTable from "@/components/ProductTable";
import QuickOrder from "@/components/QuickOrder";
import Pic from "@/components/Pic";
import { getCategories, getPrices, getProducts, getSiteSettings } from "@/lib/data";
import { getViewer } from "@/lib/supabase/server";
import { SURFACES, groupProducts, stepLabel, stepNo, systemSteps, type CatalogItem, ACCESSORY_KINDS } from "@/lib/catalog";

type SP = Promise<{ [key: string]: string | string[] | undefined }>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CatalogPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const kat = one(sp.kat);
  const pouziti = one(sp.pouziti);
  const q = one(sp.q);
  const tiles = one(sp.zobrazeni) === "dlazdice";
  const showAll = one(sp.vse) === "1";

  const [categories, viewer, site] = await Promise.all([getCategories(), getViewer(), getSiteSettings()]);
  const current = categories.find((c) => c.slug === kat);
  const topLevel = categories.filter((c) => !c.parent_id);
  const childrenOf = (id: string) => categories.filter((c) => c.parent_id === id);
  const parent = current?.parent_id ? categories.find((c) => c.id === current.parent_id) : undefined;
  const surface = SURFACES.find((s) => s.id === pouziti)?.id;
  const [products, prices] = await Promise.all([
    getProducts({ categoryIds: current ? [current.id, ...childrenOf(current.id).map((c) => c.id)] : undefined, surface, q }),
    viewer.approved || viewer.isAdmin ? getPrices() : Promise.resolve(new Map<string, number | null>()),
  ]);
  const items = groupProducts(products);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const catSlug = new Map(categories.map((c) => [c.id, c.slug]));
  const filtered = Boolean(kat || pouziti || q);
  const surfaceImg: Record<string, string | null | undefined> = {
    strechy: site?.surface_strechy_image_url, fasady: site?.surface_fasady_image_url, dlazby: site?.surface_dlazby_image_url,
  };
  const href = (next: { kat?: string; pouziti?: string; tiles?: boolean }) => {
    const p = new URLSearchParams();
    const k = next.kat ?? kat;
    const u = next.pouziti ?? pouziti;
    if (k) p.set("kat", k);
    if (u) p.set("pouziti", u);
    if (q) p.set("q", q);
    if (next.tiles ?? tiles) p.set("zobrazeni", "dlazdice");
    const s = p.toString();
    return `${s ? `/?${s}` : "/"}#katalog`;
  };
  const showPrices = viewer.approved || viewer.isAdmin;
  // Podkategorie barev: členění podle kroku nátěrového systému (podklad → barva → přísady)
  const kindSections = current && !q && items.some((it) => it.first.kind)
    ? [...ACCESSORY_KINDS.map((k) => ({ ...k, items: items.filter((it) => it.first.kind === k.id) })),
       { id: "ostatni", title: "Ostatní", note: "", items: items.filter((it) => !ACCESSORY_KINDS.some((k) => k.id === it.first.kind)) }].filter((s) => s.items.length > 0)
    : null;
  const sections = kindSections ?? (current && !q && items.some((it) => it.first.system_step)
    ? [...systemSteps(current.slug).map((st) => ({ ...st, items: items.filter((it) => it.first.system_step === st.id) })),
       { id: "ostatni", title: "Ostatní", note: "", items: items.filter((it) => !it.first.system_step) }].filter((s) => s.items.length > 0)
    : null);
  const shadeColumn = items.some((it) => it.variants.length > 1 || Boolean(it.first.group_code));
  const renderList = (list: CatalogItem[], inSection = false) => !tiles ? (
    <ProductTable items={list} catName={catName} catSlug={catSlug} prices={prices} showPrices={showPrices}
      {...(inSection ? { shadeColumn, attached: true, hideCategory: true } : {})} />
  ) : (
    <div className={`grid gap-4 grid-cols-[repeat(auto-fill,minmax(240px,1fr))] ${inSection ? "bg-card rounded-b-[22px] p-4" : ""}`}>
      {list.map((it) => (
        <ProductCard key={it.key} p={it.first} title={it.name} variants={it.variants.length > 1 ? it.variants : undefined}
          categoryName={catName.get(it.first.category_id) ?? ""} categorySlug={catSlug.get(it.first.category_id) ?? ""} price={prices.get(it.first.id)} showPrices={showPrices} />
      ))}
    </div>
  );
  const landing = Boolean(current && childrenOf(current.id).length > 0 && !showAll && !q && !pouziti);

  return (
    <>
      {!filtered && (
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-[1360px] px-6 py-10 grid gap-8 lg:grid-cols-[1.1fr_1fr] items-center">
            <div>
              <h1 className="h-display text-white text-5xl md:text-6xl">
                Technika a chemie na <span className="underline-orange">střechy, fasády a dlažby</span>
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-ondark-muted max-w-[600px]">
                Velkoobchod pro firmy, které čistí a chrání povrchy. Vysokotlaké čističe, čerpadla, nanášení chemie, impregnace,
                barvy na střechy a příslušenství. Vybíráme to, co sami používáme na zakázkách.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#katalog" className="btn bg-orange! text-ink! hover:bg-white!">Prohlédnout katalog</a>
                {!viewer.userId && <Link href="/registrace" className="btn border border-white/40 bg-transparent!">Registrace pro firmy</Link>}
              </div>
            </div>
            <Pic src={site?.hero_image_url} kind="hero" alt="Čištění střechy" className="w-full aspect-[2/1] rounded-[22px]" />
          </div>
          <div className="h-1.5 bg-orange" />
        </section>
      )}

      <section className="mx-auto max-w-[1360px] px-6 pt-8 pb-2 flex flex-wrap gap-6 items-start justify-between">
        <div className="flex-[1_1_520px]">
          {filtered ? (
            <h1 className="h-display text-4xl md:text-5xl">{q ? `Hledání: ${q}` : (current && parent ? `${parent.name}: ${current.name}` : current?.name) ?? SURFACES.find((x) => x.id === surface)?.label ?? "Katalog"}</h1>
          ) : (
            <>
              <h2 className="h-display text-3xl mb-4">Podle povrchu</h2>
              <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
                {SURFACES.map((s) => (
                  <Link key={s.id} href={`/?pouziti=${s.id}#katalog`} className="group bg-card rounded-[22px] overflow-hidden block">
                    <Pic src={surfaceImg[s.id]} kind={s.id} alt={s.label} className="w-full aspect-[2/1] group-hover:opacity-90" />
                    <div className="p-4 flex justify-between items-center">
                      <span className="h-display text-2xl">{s.label}</span>
                      <span aria-hidden="true" className="w-9 h-9 rounded-full bg-ink text-white inline-flex items-center justify-center">→</span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
          {viewer.userId && !viewer.approved && !viewer.isAdmin && (
            <p className="mt-4 bg-card rounded-2xl p-4 text-sm font-bold text-ink">
              Váš firemní účet čeká na schválení. Ceny a objednávky se zpřístupní, jakmile ho ověříme.
            </p>
          )}
        </div>
        <div className="flex-[0_1_420px] w-full">
          <QuickOrder />
        </div>
      </section>

      {!filtered && (
        <section className="mx-auto max-w-[1360px] px-6 pt-6">
          <h2 className="h-display text-3xl mb-4">Sortiment</h2>
          <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
            {topLevel.map((c) => (
              <Link key={c.id} href={`/?kat=${c.slug}#katalog`} className="group bg-card rounded-[22px] overflow-hidden block">
                <Pic src={c.image_url} kind={c.slug} alt={c.name} className="w-full aspect-[2/1] group-hover:opacity-90" />
                <div className="px-4 py-3 font-extrabold text-ink text-[15px]">{c.name}</div>
              </Link>
            ))}
            <Link href="/objednavka" className="bg-ink text-white rounded-[22px] p-5 flex flex-col justify-between min-h-[140px]">
              <span className="h-display text-white text-2xl">Znáte kódy?</span>
              <span className="text-sm text-ondark-muted">Objednejte rychle podle kódu produktu →</span>
            </Link>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1360px] px-6 py-4 grid gap-3 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        {["Ceny podle vaší smlouvy, bez DPH", "Proforma faktura ke každé objednávce", "Bezpečnostní a technické listy ke stažení", "Poradíme s technologií: +420 774 509 409"].map((t) => (
          <div key={t} className="bg-card rounded-2xl px-4 py-3.5 flex gap-2.5 items-center text-sm font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-orange flex-none" />
            {t}
          </div>
        ))}
      </section>

      <div id="katalog" className="mx-auto max-w-[1360px] px-6 pt-8 pb-12 flex flex-wrap gap-7 items-start scroll-mt-4">
        <nav aria-label="Kategorie" className="flex-[1_1_250px] max-w-[300px] flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <div className="h-display text-xl mb-1.5">Kategorie</div>
            {[{ id: "", slug: "", name: "Vše" }, ...topLevel].map((c) => {
              const on = c.slug === (current?.slug ?? "");
              const subs = c.id ? childrenOf(c.id) : [];
              return (
                <div key={c.slug || "all"} className="flex flex-col gap-1">
                  <Link href={href({ kat: c.slug })}
                    className={`flex items-center min-h-11 px-3.5 rounded-xl text-[15px] font-bold ${on ? "bg-ink text-white" : "text-ink hover:bg-white"}`}
                    aria-current={on ? "page" : undefined}>
                    {c.name}
                  </Link>
                  {subs.map((s) => {
                    const sOn = s.slug === current?.slug;
                    return (
                      <Link key={s.slug} href={href({ kat: s.slug })}
                        className={`flex items-center gap-2 min-h-10 ml-4 px-3.5 rounded-xl text-sm font-bold ${sOn ? "bg-ink text-white" : "text-ink hover:bg-white"}`}
                        aria-current={sOn ? "page" : undefined}>
                        <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full flex-none ${sOn ? "bg-orange" : "bg-[#9A9BA0]"}`} />
                        {s.name}
                      </Link>
                    );
                  })}
                </div>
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
            <div>
              {parent && <div className="text-sm font-bold text-muted">{parent.name}</div>}
              <h2 className="h-display text-[34px]">{current?.name ?? "Celý katalog"}</h2>
            </div>
            <div className={`flex items-center gap-3 ${landing ? "hidden" : ""}`}>
              <span className="text-sm text-muted">{items.length} produktů</span>
              <div className="inline-flex rounded-full bg-white p-1" role="group" aria-label="Zobrazení">
                {[{ on: !tiles, label: "Tabulka", t: false }, { on: tiles, label: "Dlaždice", t: true }].map((o) => (
                  <Link key={o.label} href={href({ tiles: o.t })} aria-current={o.on ? "true" : undefined}
                    className={`h-9 px-4 rounded-full text-sm font-bold inline-flex items-center ${o.on ? "bg-ink text-white" : "text-ink"}`}>
                    {o.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          {current?.description && <p className="text-[15px] text-muted max-w-[820px] -mt-2">{current.description}</p>}
          {current && childrenOf(current.id).length > 0 && (showAll || Boolean(q) || Boolean(pouziti)) && (
            <div className="flex flex-wrap gap-2">
              {childrenOf(current.id).map((s) => (
                <Link key={s.slug} href={href({ kat: s.slug })} className="h-10 px-4 rounded-full bg-white text-ink text-sm font-bold border border-[#C9CACC] inline-flex items-center hover:border-ink">
                  {s.name} →
                </Link>
              ))}
            </div>
          )}
          {current && landing ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {childrenOf(current.id).map((s) => (
                  <Link key={s.slug} href={href({ kat: s.slug })} className="group bg-card rounded-[22px] overflow-hidden flex flex-col">
                    <Pic src={s.image_url} kind={s.slug} alt={s.name} className="w-full aspect-[16/9] group-hover:opacity-90" />
                    <div className="p-5 flex flex-col gap-2 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <span className="h-display text-3xl">{s.name}</span>
                        <span aria-hidden="true" className="w-10 h-10 rounded-full bg-ink text-white inline-flex items-center justify-center group-hover:bg-orange group-hover:text-ink">→</span>
                      </div>
                      {s.description && <p className="text-sm text-muted leading-relaxed">{s.description}</p>}
                    </div>
                  </Link>
                ))}
              </div>
              <Link href={`/?kat=${current.slug}&vse=1#katalog`} className="text-sm font-bold underline self-start">Zobrazit všech {items.length} produktů najednou</Link>
            </>
          ) : items.length === 0 ? (
            <p className="bg-card rounded-2xl p-6 text-muted">Zatím tu nic není. Zkuste jinou kategorii nebo nám zavolejte.</p>
          ) : sections ? (
            <div className="flex flex-col gap-8">
              <nav aria-label={kindSections ? "Druhy příslušenství" : "Postup nátěru"} className="grid gap-3 sm:grid-flow-col sm:auto-cols-fr">
                {sections.map((sec, i) => (
                  <a key={sec.id} href={`#krok-${sec.id}`} className="group relative bg-white rounded-[16px] px-4 py-3 flex items-center gap-3 border border-[#ECEAE5] hover:border-ink">
                    {stepNo(sec.title) ? <span className="h-display text-lg w-8 h-8 shrink-0 rounded-full bg-orange text-ink inline-flex items-center justify-center">{stepNo(sec.title)}</span>
                      : <span aria-hidden="true" className="w-2.5 h-2.5 shrink-0 rounded-full bg-orange" />}
                    <span className="min-w-0">
                      <span className="block text-[15px] font-extrabold leading-tight">{stepLabel(sec.title)}</span>
                      <span className="block text-xs text-muted mt-0.5">{sec.items.length} {sec.items.length === 1 ? "produkt" : sec.items.length < 5 ? "produkty" : "produktů"}</span>
                    </span>
                    {!kindSections && i < sections.length - 1 && (
                      <span aria-hidden="true" className="hidden sm:inline-flex absolute -right-[14px] top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-surface border border-[#ECEAE5] text-muted text-xs items-center justify-center">→</span>
                    )}
                  </a>
                ))}
              </nav>
              {sections.map((sec) => (
                <section key={sec.id} id={`krok-${sec.id}`} className="scroll-mt-24">
                  <div className="bg-white rounded-t-[22px] border-b border-[#ECEAE5] px-5 py-3.5 flex items-center gap-3 flex-wrap">
                    {stepNo(sec.title) ? <span className="h-display text-lg w-8 h-8 shrink-0 rounded-full bg-orange text-ink inline-flex items-center justify-center">{stepNo(sec.title)}</span>
                      : <span aria-hidden="true" className="w-2.5 h-2.5 shrink-0 rounded-full bg-orange" />}
                    <h3 className="h-display text-xl md:text-[22px] flex-1 min-w-[200px]">{stepLabel(sec.title)}</h3>
                    {sec.note && <p className="text-[13px] text-muted">{sec.note}</p>}
                  </div>
                  {renderList(sec.items, true)}
                </section>
              ))}
            </div>
          ) : (
            renderList(items)
          )}
        </div>
      </div>
    </>
  );
}
