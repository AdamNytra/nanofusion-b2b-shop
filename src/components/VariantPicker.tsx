"use client";

import Link from "next/link";
import { useState } from "react";
import { AddToCart } from "@/components/cart";

export type VariantOption = { code: string; name: string; label: string; color: string | null; unit: string; price: string | null; priceVat?: string | null };

export function Swatch({ color, size = 18 }: { color: string | null; size?: number }) {
  return (
    <span aria-hidden="true" className="inline-block rounded-md border border-black/15 flex-none"
      style={{ width: size, height: size, background: color ?? "transparent" }} />
  );
}

/** Řádek tabulky pro skupinu odstínů: výběr odstínu, cena, množství a přidání do objednávky. */
export function VariantRowControls({ options, showPrices }: { options: VariantOption[]; showPrices: boolean }) {
  const [code, setCode] = useState(options[0].code);
  const v = options.find((o) => o.code === code) ?? options[0];
  return (
    <>
      <td className="py-3 px-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex-none w-[60px] h-[60px] rounded-xl border border-black/15 shadow-[inset_0_0_0_3px_rgba(255,255,255,0.6)]"
            style={{ background: v.color ?? "transparent" }} title={v.label} />
          <div className="min-w-0">
            <label className="sr-only" htmlFor={`v-${options[0].code}`}>Odstín</label>
            <select id={`v-${options[0].code}`} value={code} onChange={(e) => setCode(e.target.value)} className="input h-10 min-h-10 py-0 text-sm max-w-[170px]">
              {options.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
            </select>
            <div className="text-xs text-muted mt-1">Kód {v.code}</div>
          </div>
        </div>
      </td>
      <td className="py-3 px-3 text-right whitespace-nowrap">
        {showPrices ? (
          <>
            <div className="font-extrabold text-ink tabular-nums">{v.price ?? "Na dotaz"}</div>
            <div className="text-xs text-muted">/ {v.unit}</div>
            {v.priceVat && <div className="text-xs text-muted tabular-nums mt-0.5">{v.priceVat}</div>}
          </>
        ) : (
          <Link href="/prihlaseni" className="text-xs font-bold text-ink underline">Po přihlášení</Link>
        )}
      </td>
      <td className="py-3 pl-3 pr-4">
        <AddToCart key={v.code} code={v.code} name={v.name} unit={v.unit} withQty compact />
      </td>
    </>
  );
}
