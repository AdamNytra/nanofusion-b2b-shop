"use client";

import { useState } from "react";
import { useCart } from "@/components/cart";
import { findProductByCode } from "@/app/actions";

export default function QuickOrder() {
  const { add } = useCart();
  const [code, setCode] = useState("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return setMsg("Zadejte kód produktu.");
    setBusy(true);
    const p = await findProductByCode(c);
    setBusy(false);
    if (!p) return setMsg(`Kód ${c} jsme nenašli.`);
    add({ code: p.code, name: p.name, unit: p.unit }, qty);
    setMsg(`Přidáno: ${p.name} (${qty} ${p.unit})`);
    setCode("");
    setQty(1);
  }

  return (
    <form onSubmit={submit} className="bg-card rounded-[22px] p-5 flex flex-col gap-2.5">
      <label htmlFor="quick" className="h-display text-[22px]">Rychlá objednávka podle kódu</label>
      <div className="flex gap-2">
        <input id="quick" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Kód, např. NF-HD-20" className="input flex-1 min-w-0" autoComplete="off" />
        <label className="sr-only" htmlFor="quick-qty">Množství</label>
        <input id="quick-qty" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="input w-20 flex-none text-center" />
        <button className="btn flex-none" disabled={busy}>Přidat</button>
      </div>
      <div className="text-[13px] text-muted min-h-[18px]" aria-live="polite">{msg}</div>
    </form>
  );
}
