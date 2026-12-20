import Link from "next/link";
import { notFound } from "next/navigation";
import Illustration from "@/components/Illustration";
import { keySpecs } from "@/components/KeySpecs";
import { AddToCart } from "@/components/cart";
import { Swatch } from "@/components/VariantPicker";
import { SuitableFor } from "@/components/ProductTable";
import { createClient, getViewer } from "@/lib/supabase/server";
import { formatPrice, PRODUCT_COLUMNS, stepLabel, stepNo, suitableFor, surfaceLabel, systemSteps, type Product } from "@/lib/catalog";

export default async function ProductPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("products").select(`${PRODUCT_COLUMNS}, categories(name, slug, parent:parent_id(name, slug))`)
    .eq("code", decodeURIComponent(code)).eq("active", true).maybeSingle();
  if (!data) notFound();
  const p = data as unknown as Product & { categories: { name: string; slug: string; parent: { name: string; slug: string } | null } | null };
  let siblings: { code: string; variant_name: string | null; variant_color: string | null }[] = [];
  if (p.group_code) {
    const { data: sib } = await supabase.from("products").select("code, variant_name, variant_color")
      .eq("group_code", p.group_code).eq("active", true).order("variant_name");
    siblings = sib ?? [];
  }
  // „Do systému patří“: ostatní kroky nátěrového systému ve stejné kategorii
  type SysItem = { code: string; name: string; group_code: string | null; group_name: string | null; system_step: string | null; image_url: string | null };
  let system: { id: string; title: string; items: SysItem[] }[] = [];
  if (p.system_step && p.categories) {
    const { data: rel } = await supabase.from("products").select("code, name, group_code, group_name, system_step, image_url")
      .eq("category_id", p.category_id).eq("active", true).not("system_step", "is", null).order("name");
    const seen = new Set<string>();
    const uniq = ((rel ?? []) as SysItem[]).filter((r) => {
      const key = r.group_code ?? r.code;
      if (seen.has(key) || key === (p.group_code ?? p.code)) return false;
      seen.add(key); return true;
    });
    system = systemSteps(p.categories.slug).map((st) => ({ id: st.id, title: st.title, items: uniq.filter((r) => r.system_step === st.id) }))
      .filter((st) => st.items.length > 0 || st.id === p.system_step);
  }
  const colorChart = p.group_code && siblings.length > 1 ? `/vzornik/${p.group_code.toLowerCase()}.pdf` : null;
  const viewer = await getViewer();
  const showPrices = viewer.approved || viewer.isAdmin;
  let price: number | null = null;
  if (showPrices) {
    const { data: pr } = await supabase.rpc("price_for", { p_product: p.id, p_qty: 1 });
    price = pr as number | null;
  }

  const specs = keySpecs(p);
  const tiles = [
    ...specs.map((x) => ({ k: x.label, v: x.value, hi: true })),
    ...(p.params ?? []).filter((r) => !/tlak|průtok|^palivo/i.test(r.k) && r.v.length <= 22).map((r) => ({ k: r.k, v: r.v.replace(/,\s*[\d,]+\s*HP$/, ""), hi: false })),
  ].slice(0, 4);
  const paras = (p.description ?? "").split(/\n\s*\n/).filter(Boolean);
  const catLabel = p.categories?.parent ? `${p.categories.parent.name} · ${p.categories.name}` : p.categories?.name;

  return (
    <div>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-[1240px] px-6 pt-6 pb-10">
          <nav className="text-sm text-ondark-muted mb-6">
            <Link href="/" className="hover:text-white underline">Katalog</Link>
            {p.categories?.parent && <> / <Link href={`/?kat=${p.categories.parent.slug}`} className="hover:text-white underline">{p.categories.parent.name}</Link></>}
            {p.categories && <> / <Link href={`/?kat=${p.categories.slug}`} className="hover:text-white underline">{p.categories.name}</Link></>}
          </nav>
          <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] items-stretch">
            <div className="relative bg-white rounded-[26px] p-6 flex items-center justify-center lg:min-h-[420px]">
              <span aria-hidden="true" className="absolute top-5 left-5 w-3 h-3 rounded-full bg-orange" />
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt={p.name} className="w-full aspect-[4/3] object-contain lg:absolute lg:inset-6 lg:w-[calc(100%-3rem)] lg:h-[calc(100%-3rem)] lg:aspect-auto" />
              ) : (
                <Illustration kind={p.categories?.parent?.slug ?? p.categories?.slug ?? ""} className="w-full aspect-[4/3] rounded-[18px]" label="Ilustrační obrázek" />
              )}
            </div>
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-extrabold tracking-wide leading-none -mb-1">
                {catLabel && <span className="text-orange uppercase">{catLabel}</span>}
                <span className="text-ondark-muted">Kód {p.code}</span>
              </div>
              <h1 className="h-display text-white! text-3xl md:text-[38px]">
                {(p.group_name ?? p.name).split(/(\S*\d\S*)/).map((part, i) =>
                  i % 2 ? <span key={i} className="whitespace-nowrap">{part.replace(/-/g, "\u2011")}</span> : part)}
              </h1>
              <SuitableFor text={suitableFor(p)} dark />
              {tiles.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {tiles.map((t) => (
                    <div key={t.k} className={`rounded-2xl px-4 py-3 ${t.hi ? "bg-orange text-ink" : "bg-white/10 text-white"}`}>
                      <div className={`text-xs font-extrabold uppercase tracking-wide ${t.hi ? "text-ink/70" : "text-ondark-muted"}`}>{t.k}</div>
                      <div className="h-display text-[28px] leading-tight! mt-0.5" style={{ color: "inherit" }}>{t.v}</div>
                    </div>
                  ))}
                </div>
              )}
              {siblings.length > 1 && (
                <div className="flex flex-col gap-2">
                  <div className="text-sm font-bold">Odstín: <span className="font-extrabold text-orange">{p.variant_name}</span> <span className="text-ondark-muted font-normal">(barvy jsou orientační)</span></div>
                  <div className="flex flex-wrap gap-2">
                    {siblings.map((sb) => {
                      const on = sb.code === p.code;
                      return (
                        <Link key={sb.code} href={`/produkt/${encodeURIComponent(sb.code)}`} aria-current={on ? "true" : undefined}
                          className={`inline-flex items-center gap-2 h-10 pl-1.5 pr-3 rounded-xl border text-sm font-bold ${on ? "border-orange bg-white text-ink" : "border-white/25 text-white hover:border-white"}`}>
                          <Swatch color={sb.variant_color} size={26} />{sb.variant_name}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="bg-white text-ink rounded-[22px] p-5 flex flex-col gap-3">
                {showPrices ? (
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-3xl font-extrabold text-ink tabular-nums">{formatPrice(price) ?? "Cena na dotaz"}</span>
                    <span className="text-sm text-muted">bez DPH / {p.unit}</span>
                  </div>
                ) : (
                  <Link href="/prihlaseni" className="font-bold underline">Cenu uvidíte po přihlášení firemního účtu</Link>
                )}
                <AddToCart code={p.code} name={p.name} unit={p.unit} withQty />
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-full bg-surface px-3 py-1.5">Dodání: {p.lead_time ?? "na dotaz"}</span>
                  {p.pack_size && <span className="rounded-full bg-surface px-3 py-1.5">Balení: {p.pack_size}</span>}
                  <span className="rounded-full bg-surface px-3 py-1.5">DPH {p.vat_rate} %</span>
                  <span className="rounded-full bg-surface px-3 py-1.5">Proforma ke každé objednávce</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="h-1.5 bg-orange" />
      </section>

      <div className="mx-auto max-w-[1240px] px-6 py-10 grid gap-8 lg:grid-cols-[1.05fr_1fr] items-start">
        <div className="flex flex-col gap-4">
          <h2 className="h-display text-3xl">Popis</h2>
          {paras.length > 0 ? paras.map((t, i) => (
            <p key={i} className={`leading-relaxed whitespace-pre-line ${i === 0 ? "text-lg text-ink font-bold" : "text-body"}`}>{t}</p>
          )) : <p className="text-muted">Popis doplníme. S výběrem poradíme na +420 774 509 409.</p>}
          {p.surfaces.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-1">
              {p.surfaces.map((sf) => (
                <Link key={sf} href={`/?pouziti=${sf}#katalog`} className="h-9 px-3.5 rounded-full bg-white border border-[#C9CACC] text-sm font-bold inline-flex items-center gap-2 hover:border-ink">
                  <span aria-hidden="true" className="w-2 h-2 rounded-full bg-orange" />{surfaceLabel(sf)}
                </Link>
              ))}
            </div>
          )}
          {(p.prep_text || p.application_text) && (
            <div className="grid gap-3 sm:grid-cols-2 mt-2">
              {p.prep_text && (
                <div className="bg-white rounded-[22px] p-5 border-t-4 border-orange">
                  <h2 className="h-display text-xl mb-2">Příprava podkladu</h2>
                  <p className="text-[14px] leading-relaxed text-body">{p.prep_text}</p>
                </div>
              )}
              {p.application_text && (
                <div className={`bg-white rounded-[22px] p-5 border-t-4 border-ink ${p.prep_text ? "" : "sm:col-span-2"}`}>
                  <h2 className="h-display text-xl mb-2">Aplikace</h2>
                  <p className="text-[14px] leading-relaxed text-body">{p.application_text}</p>
                </div>
              )}
            </div>
          )}
          <div className="bg-ink text-white rounded-[22px] p-5 mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="h-display text-white! text-2xl">Poradíme s technologií</div>
              <div className="text-sm text-ondark-muted">Sami to používáme na zakázkách. Zavolejte, než objednáte.</div>
            </div>
            <a href="tel:+420774509409" className="btn bg-orange! text-ink! hover:bg-white!">+420 774 509 409</a>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          {p.params?.length > 0 && (
            <div className="bg-white rounded-[22px] overflow-hidden">
              <h2 className="h-display text-2xl px-5 pt-5 pb-3"><span className="underline-orange">Technické parametry</span></h2>
              <table className="w-full text-sm">
                <tbody>
                  {p.params.map((r, i) => {
                    const hi = /tlak|průtok/i.test(r.k);
                    return (
                      <tr key={r.k} className={hi ? "bg-orange/20" : i % 2 ? "" : "bg-surface"}>
                        <th scope="row" className={`text-left py-2.5 px-5 w-1/2 align-top ${hi ? "font-extrabold text-ink border-l-4 border-orange" : "font-normal text-muted"}`}>{r.k}</th>
                        <td className={`py-2.5 px-5 text-ink ${hi ? "font-extrabold text-base" : "font-bold"}`}>{r.v}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {(p.tds_url || p.sds_url || colorChart) && (
            <div className="bg-white rounded-[22px] p-5 flex flex-col gap-3">
              <h2 className="h-display text-2xl">Ke stažení</h2>
              {p.tds_url && (
                <a href={p.tds_url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-[#ECEAE5] px-4 py-3 hover:border-ink">
                  <span className="w-10 h-10 rounded-lg bg-ink text-orange font-extrabold text-xs inline-flex items-center justify-center">PDF</span>
                  <span className="font-extrabold text-ink">Technický list</span>
                  <span className="ml-auto text-muted text-sm">česky</span>
                </a>
              )}
              {colorChart && (
                <a href={colorChart} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-[#ECEAE5] px-4 py-3 hover:border-ink">
                  <span className="w-10 h-10 rounded-lg overflow-hidden grid grid-cols-2 border border-[#ECEAE5]">
                    {siblings.slice(0, 4).map((sb) => <span key={sb.code} style={{ background: sb.variant_color ?? "transparent" }} />)}
                  </span>
                  <span className="font-extrabold text-ink">Vzorník odstínů</span>
                  <span className="ml-auto text-muted text-sm">{siblings.length} odstínů · PDF</span>
                </a>
              )}
              <p className="text-sm text-muted">
                {p.sds_url ? (
                  <a href={p.sds_url} className="underline font-bold text-ink" target="_blank" rel="noreferrer">Bezpečnostní list</a>
                ) : (
                  <>Bezpečnostní list na vyžádání: <a href="tel:+420774509409" className="underline font-bold text-ink">+420 774 509 409</a></>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
      {system.length > 1 && (
        <section className="mx-auto max-w-[1240px] px-6 pb-12">
          <div className="bg-white rounded-[22px] p-5 md:p-6">
            <div className="flex items-end justify-between gap-3 flex-wrap mb-4">
              <h2 className="h-display text-2xl"><span className="underline-orange">Do systému patří</span></h2>
              <Link href={`/?kat=${p.categories?.slug}#katalog`} className="text-sm font-bold underline">Celý postup v katalogu →</Link>
            </div>
            <div className="grid gap-4 sm:grid-flow-col sm:auto-cols-fr">
              {system.map((st) => (
                <div key={st.id} className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-extrabold">
                    <span className="h-display text-base w-7 h-7 rounded-full bg-orange text-ink inline-flex items-center justify-center">{stepNo(st.title)}</span>
                    {stepLabel(st.title)}
                  </div>
                  {st.id === p.system_step && (
                    <div className="rounded-xl border-2 border-ink px-3 py-2 text-sm font-extrabold bg-surface">Tento produkt</div>
                  )}
                  {st.items.map((r) => (
                    <Link key={r.code} href={`/produkt/${encodeURIComponent(r.code)}`} className="flex items-center gap-3 rounded-xl border border-[#ECEAE5] px-3 py-2 hover:border-ink">
                      {r.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.image_url} alt="" className="w-10 h-10 object-contain shrink-0" />
                      )}
                      <span className="text-sm font-bold leading-snug">{(r.group_name ?? r.name).replace(/,\s*\d+\s*l$/, "")}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
