import Link from "next/link";
import { AddToCart } from "@/components/cart";
import Pic from "@/components/Pic";
import { formatPrice, surfaceLabel, type Product } from "@/lib/catalog";

export default function ProductTable({ products, catName, catSlug, prices, showPrices }: {
  products: Product[]; catName: Map<string, string>; catSlug: Map<string, string>;
  prices: Map<string, number | null>; showPrices: boolean;
}) {
  return (
    <div className="bg-white rounded-[22px] overflow-x-auto">
      <table className="w-full text-sm border-collapse min-w-[760px]">
        <thead>
          <tr className="text-left text-xs font-extrabold uppercase tracking-wide text-muted border-b border-[#ECEAE5]">
            <th scope="col" className="py-3 pl-4 pr-2 w-14"><span className="sr-only">Obrázek</span></th>
            <th scope="col" className="py-3 px-2 w-28">Kód</th>
            <th scope="col" className="py-3 px-2">Produkt</th>
            <th scope="col" className="py-3 px-2 w-28">Balení</th>
            <th scope="col" className="py-3 px-2 w-32">Dodání</th>
            <th scope="col" className="py-3 px-2 w-32 text-right">Cena bez DPH</th>
            <th scope="col" className="py-3 pl-2 pr-4 w-48"><span className="sr-only">Objednat</span></th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const url = `/produkt/${encodeURIComponent(p.code)}`;
            const price = prices.get(p.id);
            return (
              <tr key={p.id} className="border-b border-[#ECEAE5] last:border-0 hover:bg-surface/60 align-middle">
                <td className="py-2 pl-4 pr-2">
                  <Link href={url} tabIndex={-1} aria-hidden="true">
                    <Pic src={p.image_url} kind={catSlug.get(p.category_id) ?? ""} alt="" className="w-12 h-12 rounded-lg" />
                  </Link>
                </td>
                <td className="py-2 px-2 font-extrabold text-muted text-xs tabular-nums">{p.code}</td>
                <td className="py-2 px-2">
                  <Link href={url} className="font-extrabold text-ink hover:underline leading-snug">{p.name}</Link>
                  <div className="text-xs text-muted mt-0.5">
                    {catName.get(p.category_id)}{p.surfaces.length > 0 && ` · ${p.surfaces.map(surfaceLabel).join(", ")}`}
                  </div>
                </td>
                <td className="py-2 px-2 text-ink">{p.pack_size ?? p.unit}</td>
                <td className="py-2 px-2 text-muted">{p.lead_time ?? "na dotaz"}</td>
                <td className="py-2 px-2 text-right whitespace-nowrap">
                  {showPrices ? (
                    <>
                      <div className="font-extrabold text-ink tabular-nums">{formatPrice(price) ?? "Na dotaz"}</div>
                      <div className="text-xs text-muted">/ {p.unit}</div>
                    </>
                  ) : (
                    <Link href="/prihlaseni" className="text-xs font-bold text-ink underline">Po přihlášení</Link>
                  )}
                </td>
                <td className="py-2 pl-2 pr-4">
                  <AddToCart code={p.code} name={p.name} unit={p.unit} withQty compact />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
