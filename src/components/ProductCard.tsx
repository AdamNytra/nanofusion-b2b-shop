import Link from "next/link";
import { AddToCart } from "@/components/cart";
import Illustration from "@/components/Illustration";
import KeySpecs from "@/components/KeySpecs";
import { SuitableFor } from "@/components/ProductTable";
import { Swatch } from "@/components/VariantPicker";
import { formatPrice, formatVat, suitableFor, surfaceLabel, type Product } from "@/lib/catalog";

export default function ProductCard({ p, title, variants, categoryName, categorySlug, price, showPrices }: {
  p: Product; title?: string; variants?: Product[]; categoryName: string; categorySlug: string; price: number | null | undefined; showPrices: boolean;
}) {
  return (
    <article className="bg-card rounded-[22px] p-3.5 flex flex-col gap-2.5">
      <Link href={`/produkt/${encodeURIComponent(p.code)}`} className="block relative">
        {p.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image_url} alt={p.name} className="aspect-[4/3] w-full object-contain rounded-[14px] bg-surface" />
        ) : (
          <Illustration kind={categorySlug} className="aspect-[4/3] w-full rounded-[14px]" label={`Ilustrační obrázek: ${categoryName}`} />
        )}
        <KeySpecs p={p} overlay />
      </Link>
      <div className="flex justify-between gap-2 text-xs font-extrabold text-muted tracking-wide">
        <span>{p.code}</span>
        <span>{categoryName}</span>
      </div>
      <h3 className="text-base leading-snug font-extrabold text-ink min-h-11">
        <Link href={`/produkt/${encodeURIComponent(p.code)}`} className="hover:underline">{title ?? p.name}</Link>
      </h3>
      <SuitableFor text={suitableFor(p)} />
      {variants && (
        <div className="flex items-center gap-1 flex-wrap text-[13px] text-muted">
          {variants.slice(0, 10).map((v) => <Swatch key={v.id} color={v.variant_color} size={14} />)}
          <span className="ml-1">{variants.length} odstínů</span>
        </div>
      )}
      <div className="text-[13px] text-muted">{p.surfaces.map(surfaceLabel).join(" · ")}</div>
      {p.lead_time && <div className="text-[13px] text-muted">Dodání: {p.lead_time}</div>}
      <div className="flex justify-between items-baseline border-t border-[#ECEAE5] pt-2.5 mt-auto">
        {showPrices ? (
          <>
            <span className="flex flex-col">
              <span className="text-lg font-extrabold text-ink">{formatPrice(price) ?? "Cena na dotaz"}</span>
              {formatVat(price, p.vat_rate) && <span className="text-xs text-muted tabular-nums">{formatVat(price, p.vat_rate)}</span>}
            </span>
            <span className="text-xs text-muted">bez DPH / {p.unit}</span>
          </>
        ) : (
          <Link href="/prihlaseni" className="text-sm font-bold text-ink underline">Cenu uvidíte po přihlášení</Link>
        )}
      </div>
      {variants ? (
        <Link href={`/produkt/${encodeURIComponent(p.code)}`} className="btn">Vybrat odstín</Link>
      ) : (
        <AddToCart code={p.code} name={p.name} unit={p.unit} />
      )}
    </article>
  );
}
