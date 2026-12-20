import Link from "next/link";
import { AddToCart } from "@/components/cart";
import KeySpecs from "@/components/KeySpecs";
import Pic from "@/components/Pic";
import { Swatch, VariantRowControls } from "@/components/VariantPicker";
import { formatPrice, formatVat, suitableFor, surfaceLabel, type CatalogItem } from "@/lib/catalog";

export default function ProductTable({ items, catName, catSlug, prices, showPrices, shadeColumn, attached, hideCategory }: {
  items: CatalogItem[]; catName: Map<string, string>; catSlug: Map<string, string>;
  prices: Map<string, number | null>; showPrices: boolean;
  /** Vynutí sloupec Odstín (sjednocení šířek sloupců mezi sekcemi). */
  shadeColumn?: boolean;
  /** Tabulka navazuje na hlavičku sekce (bez horního zaoblení). */
  attached?: boolean;
  /** Skryje řádek kategorie/použití (v sekcích podkategorie je zbytečný). */
  hideCategory?: boolean;
}) {
  const anyGrouped = shadeColumn ?? items.some((it) => it.variants.length > 1 || Boolean(it.first.group_code));
  return (
    <div className={`bg-white overflow-x-auto ${attached ? "rounded-b-[22px]" : "rounded-[22px]"}`}>
      <table className="w-full text-sm border-collapse min-w-[820px]">
        <thead>
          <tr className="text-left text-xs font-extrabold uppercase tracking-wide text-muted border-b border-[#ECEAE5]">
            <th scope="col" className="py-3 pl-4 pr-3 w-[166px]"><span className="sr-only">Obrázek</span></th>
            <th scope="col" className="py-3 px-3">Produkt</th>
            {anyGrouped && <th scope="col" className="py-3 px-3 w-64">Odstín</th>}
            <th scope="col" className="py-3 px-3 w-32 text-right">Cena bez DPH</th>
            <th scope="col" className="py-3 pl-3 pr-4 w-48"><span className="sr-only">Objednat</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => {
            const p = it.first;
            const url = `/produkt/${encodeURIComponent(p.code)}`;
            const grouped = it.variants.length > 1 || Boolean(p.group_code);
            const meta = [
              !grouped && `Kód ${p.code}`,
              p.pack_size && `Balení ${p.pack_size}`,
              `Dodání ${p.lead_time ?? "na dotaz"}`,
            ].filter(Boolean).join(" · ");
            return (
              <tr key={it.key} className="border-b border-[#ECEAE5] last:border-0 hover:bg-surface/60 align-middle">
                <td className="py-3 pl-4 pr-3">
                  <Link href={url} tabIndex={-1} aria-hidden="true" className="block">
                    <Pic src={p.image_url} kind={catSlug.get(p.category_id) ?? ""} alt="" className="w-[150px] h-[112px] rounded-xl object-contain! bg-white border border-[#ECEAE5]" />
                  </Link>
                </td>
                <td className="py-3 px-3">
                  <Link href={url} className="text-[15px] font-extrabold text-ink hover:underline leading-snug">{it.name}</Link>
                  <div className="mt-1.5 empty:hidden"><KeySpecs p={p} size="md" /></div>
                  <div className="text-xs text-muted mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <span>{meta}</span>
                    {grouped && (
                      <span className="inline-flex items-center gap-0.5" title={`${it.variants.length} odstínů`}>
                        · {it.variants.slice(0, 8).map((v) => <Swatch key={v.id} color={v.variant_color} size={10} />)}
                        <span className="ml-1">{it.variants.length} odstínů</span>
                      </span>
                    )}
                  </div>
                  <SuitableFor text={suitableFor(p)} />
                  {!hideCategory && <div className="text-xs text-muted mt-1">{catName.get(p.category_id)}{p.surfaces.length > 0 && ` · ${p.surfaces.map(surfaceLabel).join(", ")}`}</div>}
                </td>
                {grouped ? (
                  <VariantRowControls showPrices={showPrices} options={it.variants.map((v) => ({
                    code: v.code, name: v.name, label: v.variant_name ?? v.code, color: v.variant_color, unit: v.unit,
                    price: formatPrice(prices.get(v.id)), priceVat: formatVat(prices.get(v.id), v.vat_rate),
                  }))} />
                ) : (
                  <>
                    {anyGrouped && <td className="py-3 px-3 text-muted">–</td>}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {showPrices ? (
                        <>
                          <div className="font-extrabold text-ink tabular-nums text-base">{formatPrice(prices.get(p.id)) ?? "Na dotaz"}</div>
                          <div className="text-xs text-muted">/ {p.unit}</div>
                          {formatVat(prices.get(p.id), p.vat_rate) && <div className="text-xs text-muted tabular-nums mt-0.5">{formatVat(prices.get(p.id), p.vat_rate)}</div>}
                        </>
                      ) : (
                        <Link href="/prihlaseni" className="text-xs font-bold text-ink underline">Po přihlášení</Link>
                      )}
                    </td>
                    <td className="py-3 pl-3 pr-4">
                      <AddToCart code={p.code} name={p.name} unit={p.unit} withQty compact />
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** „Vhodné na“ jako jemný řádek krytin oddělených tečkou. */
export function SuitableFor({ text, dark }: { text: string | null; dark?: boolean }) {
  if (!text) return null;
  const parts = text.split(/,\s*(?![^()]*\))/).map((t) => t.trim()).filter(Boolean);
  return (
    <p className={`mt-1.5 text-[13px] leading-snug ${dark ? "text-white/80" : "text-ink/75"}`}>
      <span className={`font-bold ${dark ? "text-orange" : "text-ink"}`}>Vhodné na: </span>
      {parts.map((t, i) => (
        <span key={t}>{i > 0 && <span aria-hidden="true" className="text-orange font-bold"> · </span>}{t}</span>
      ))}
    </p>
  );
}
