"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/cart";
import { submitOrder } from "./actions";

export default function CartView({ loggedIn, approved }: { loggedIn: boolean; approved: boolean }) {
  const { lines, setQty, clear } = useCart();
  const router = useRouter();
  const [note, setNote] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(kind: "order" | "quote") {
    setBusy(true);
    setError("");
    const res = await submitOrder({ items: lines.map((l) => ({ code: l.code, qty: l.qty })), note, shippingAddress: address, kind });
    setBusy(false);
    if (res.error) return setError(res.error);
    clear();
    router.push(`/ucet/${res.number}`);
  }

  if (lines.length === 0) {
    return <p className="bg-card rounded-2xl p-6 text-muted">Zatím nic. Přidejte produkty z <Link href="/" className="underline font-bold text-ink">katalogu</Link> nebo podle kódu.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2.5">
        {lines.map((l) => (
          <li key={l.code} className="bg-card rounded-2xl p-3.5 flex gap-3 items-center">
            <div className="flex-1 min-w-0">
              <div className="text-xs font-extrabold text-muted">{l.code}</div>
              <div className="text-[15px] font-bold text-ink">{l.name}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label={`Ubrat ${l.name}`} onClick={() => setQty(l.code, l.qty - 1)} className="w-10 h-10 rounded-xl border border-[#C9CACC] bg-white text-lg">−</button>
              <label className="sr-only" htmlFor={`q-${l.code}`}>Množství</label>
              <input id={`q-${l.code}`} type="number" min={0} value={l.qty} onChange={(e) => setQty(l.code, Math.max(0, Number(e.target.value) || 0))} className="input w-16 text-center px-1" />
              <button type="button" aria-label={`Přidat ${l.name}`} onClick={() => setQty(l.code, l.qty + 1)} className="w-10 h-10 rounded-xl border border-[#C9CACC] bg-white text-lg">+</button>
              <span className="text-sm text-muted w-14">{l.unit}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">Ceny a součet bez DPH spočítáme podle vašeho ceníku při odeslání a najdete je na proforma faktuře. Doprava se počítá podle hmotnosti (balík do 30 kg 170 Kč, paleta od 1 000 Kč), při objednávce nad 30 000 Kč bez DPH je zdarma.</p>

      <label className="flex flex-col gap-1.5"><span className="label">Doručovací adresa (pokud jiná než sídlo)</span>
        <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} className="input py-2" /></label>
      <label className="flex flex-col gap-1.5"><span className="label">Poznámka</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="input py-2" /></label>

      {error && <p role="alert" className="text-sm font-bold text-[#B42318]">{error}</p>}

      {!loggedIn ? (
        <Link href="/prihlaseni" className="btn">Pro odeslání se přihlaste</Link>
      ) : !approved ? (
        <p className="bg-card rounded-2xl p-4 font-bold text-ink">Váš účet čeká na ověření. Objednávku půjde odeslat po schválení.</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn flex-1 min-h-[50px]" disabled={busy} onClick={() => send("order")}>Odeslat objednávku</button>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => send("quote")}>Poslat jako poptávku</button>
        </div>
      )}
    </div>
  );
}
