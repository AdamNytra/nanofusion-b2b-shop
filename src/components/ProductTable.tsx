import Link from "next/link";
import { AddToCart } from "@/components/cart";
import KeySpecs from "@/components/KeySpecs";
import Pic from "@/components/Pic";
import { Swatch, VariantRowControls } from "@/components/VariantPicker";
import { formatPrice, surfaceLabel, type CatalogItem } from "@/lib/catalog";

export default function ProductTable({ items, catName, catSlug, prices, showPrices }: {
  items: CatalogItem[]; catName: Map<string, string>; catSlug: Map<string, string>;
  prices: Map<string, number | null>; showPrices: boolean;
}) {
  return (
    <div className="bg-white rounded-[22px] overflow-x-auto">
      <table className="w-full text-sm border-collapse min-w-[860px]">
        <thead>
          <tr className="text-left text-xs font-extrabold uppercase tracking-wide text-muted border-b border-[#ECEAE5]">
            <th scope="col" className="py-3 pl-4 pr-2 w-14"><span className="sr-only">Obrázek</span></th>
            <th scope="col" className="py-3 px-2">Produkt</th>
            <th scope="col" className="py-3 px-2 w-28">Balení</th>
            <th scope="col" className="py-3 px-2 w-28">Dodání</th>
            <th scope="col" className="py-3 px-2 w-60">Kód / odstín</th>
            <th scope="col" className="py-3 px-2 w-32 text-right">Cena bez DPH</th>
            <th scope="col" className="py-3 pl-2 pr-4 w-48"><span className="sr-only">Objednat</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => {
            const p = it.first;
            const url = `/produkt/${encodeURIComponent(p.code)}`;
            const grouped = it.variants.length > 1 || Boolean(p.group_code);
            return (
              <tr key={it.key} className="border-b border-[#ECEAE5] last:border-0 hover:bg-surface/60 align-middle">
                <td className="py-2 pl-4 pr-2">
                  <Link href={url} tabIndex={-1} aria-hidden="true">
                    <Pic src={p.image_url} kind={catSlug.get(p.category_id) ?? ""} alt="" className="w-14 h-14 rounded-lg object-contain! bg-white" />
                  </Link>
                </td>
                <td className="py-2 px-2">
                  <Link href={url} className="font-extrabold text-ink hover:underline leading-snug">{it.name}</Link>
                  <div className="mt-1 empty:hidden"><KeySpecs p={p} size="sm" /></div>
                  <div className="text-xs text-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span>{catName.get(p.category_id)}{p.surfaces.length > 0 && ` · ${p.surfaces.map(surfaceLabel).join(", ")}`}</span>
                    {grouped && (
                      <span className="inline-flex items-center gap-0.5" title={`${it.variants.length} odstínů`}>
                        · {it.variants.slice(0, 8).map((v) => <Swatch key={v.id} color={v.variant_color} size={10} />)}
                        <span className="ml-1">{it.variants.length} odstínů</span>
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2 px-2 text-ink">{p.pack_size ?? p.unit}</td>
                <td className="py-2 px-2 text-muted">{p.lead_time ?? "na dotaz"}</td>
                {grouped ? (
                  <VariantRowControls showPrices={showPrices} options={it.variants.map((v) => ({
                    code: v.code, name: v.name, label: v.variant_name ?? v.code, color: v.variant_color, unit: v.unit,
                    price: formatPrice(prices.get(v.id)),
                  }))} />
                ) : (
                  <>
                    <td className="py-2 px-2 font-extrabold text-muted text-xs tabular-nums">{p.code}</td>
                    <td className="py-2 px-2 text-right whitespace-nowrap">
                      {showPrices ? (
                        <>
                          <div className="font-extrabold text-ink tabular-nums">{formatPrice(prices.get(p.id)) ?? "Na dotaz"}</div>
                          <div className="text-xs text-muted">/ {p.unit}</div>
                        </>
                      ) : (
                        <Link href="/prihlaseni" className="text-xs font-bold text-ink underline">Po přihlášení</Link>
                      )}
                    </td>
                    <td className="py-2 pl-2 pr-4">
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
