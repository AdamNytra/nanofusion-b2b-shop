import Link from "next/link";
import { notFound } from "next/navigation";
import Illustration from "@/components/Illustration";
import KeySpecs from "@/components/KeySpecs";
import { AddToCart } from "@/components/cart";
import { Swatch } from "@/components/VariantPicker";
import { createClient, getViewer } from "@/lib/supabase/server";
import { formatPrice, PRODUCT_COLUMNS, surfaceLabel, type Product } from "@/lib/catalog";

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
  const viewer = await getViewer();
  const showPrices = viewer.approved || viewer.isAdmin;
  let price: number | null = null;
  if (showPrices) {
    const { data: pr } = await supabase.rpc("price_for", { p_product: p.id, p_qty: 1 });
    price = pr as number | null;
  }

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10">
      <nav className="text-sm text-muted mb-6">
        <Link href="/" className="underline">Katalog</Link>
        {p.categories?.parent && <> / <Link href={`/?kat=${p.categories.parent.slug}`} className="underline">{p.categories.parent.name}</Link></>}
        {p.categories && <> / <Link href={`/?kat=${p.categories.slug}`} className="underline">{p.categories.name}</Link></>}
      </nav>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="relative self-start">
          {p.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image_url} alt={p.name} className="w-full aspect-[4/3] object-contain bg-card rounded-[22px]" />
          ) : (
            <Illustration kind={p.categories?.parent?.slug ?? p.categories?.slug ?? ""} className="w-full aspect-[4/3] rounded-[22px]" label="Ilustrační obrázek" />
          )}
          <div className="absolute left-4 bottom-4 right-4"><KeySpecs p={p} size="lg" /></div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="text-sm font-extrabold text-muted tracking-wide">{p.code}</div>
          <h1 className="h-display text-5xl">{p.group_name ?? p.name}</h1>
          {siblings.length > 1 && (
            <div className="flex flex-col gap-2">
              <div className="label">Odstín: <span className="font-extrabold">{p.variant_name}</span> <span className="text-muted font-normal">(barvy jsou orientační)</span></div>
              <div className="flex flex-wrap gap-2">
                {siblings.map((s) => {
                  const on = s.code === p.code;
                  return (
                    <Link key={s.code} href={`/produkt/${encodeURIComponent(s.code)}`} aria-current={on ? "true" : undefined}
                      className={`inline-flex items-center gap-2 h-10 pl-1.5 pr-3 rounded-xl border text-sm font-bold ${on ? "border-ink bg-ink text-white" : "border-[#C9CACC] bg-white text-ink hover:border-ink"}`}>
                      <Swatch color={s.variant_color} size={26} />{s.variant_name}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
          <div className="text-muted">{p.surfaces.map(surfaceLabel).join(" · ")}</div>
          {p.description && <p className="leading-relaxed whitespace-pre-line">{p.description}</p>}
          {p.params?.length > 0 && (
            <div className="bg-white rounded-2xl overflow-hidden">
              <h2 className="h-display text-xl px-4 pt-4 pb-2">Technické parametry</h2>
              <table className="w-full text-sm">
                <tbody>
                  {p.params.map((r) => (
                    <tr key={r.k} className="border-t border-[#ECEAE5]">
                      <th scope="row" className="text-left font-normal text-muted py-2 px-4 w-1/2">{r.k}</th>
                      <td className="py-2 px-4 font-bold text-ink">{r.v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <dl className="grid grid-cols-2 gap-2 text-sm bg-card rounded-2xl p-4">
            <dt className="text-muted">Jednotka</dt><dd className="font-bold">{p.unit}</dd>
            {p.pack_size && <><dt className="text-muted">Balení</dt><dd className="font-bold">{p.pack_size}</dd></>}
            {p.lead_time && <><dt className="text-muted">Dodací lhůta</dt><dd className="font-bold">{p.lead_time}</dd></>}
            <dt className="text-muted">DPH</dt><dd className="font-bold">{p.vat_rate} %</dd>
          </dl>
          {p.tds_url && (
            <div className="flex gap-3 flex-wrap">
              {p.tds_url && <a href={p.tds_url} className="btn btn-outline" target="_blank" rel="noreferrer">Technický list (PDF)</a>}
              </div>
          )}
          {(p.sds_url || p.tds_url) && (
            <p className="text-sm text-muted -mt-1">
              {p.sds_url ? (
                <a href={p.sds_url} className="underline font-bold text-ink" target="_blank" rel="noreferrer">Bezpečnostní list</a>
              ) : (
                <>Bezpečnostní list na vyžádání: <a href="tel:+420774509409" className="underline font-bold text-ink">+420 774 509 409</a></>
              )}
            </p>
          )}
          <div className="bg-card rounded-2xl p-4 flex flex-col gap-3">
            {showPrices ? (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-ink">{formatPrice(price) ?? "Cena na dotaz"}</span>
                <span className="text-sm text-muted">bez DPH / {p.unit}</span>
              </div>
            ) : (
              <Link href="/prihlaseni" className="font-bold underline">Cenu uvidíte po přihlášení firemního účtu</Link>
            )}
            <AddToCart code={p.code} name={p.name} unit={p.unit} withQty />
          </div>
        </div>
      </div>
    </div>
  );
}
