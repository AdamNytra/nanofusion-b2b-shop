"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type CartLine = { code: string; name: string; unit: string; qty: number };

type CartCtx = {
  lines: CartLine[];
  count: number;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (code: string, qty: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "nf-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, loaded]);

  const value: CartCtx = {
    lines,
    count: lines.reduce((a, l) => a + l.qty, 0),
    add: (line, qty = 1) =>
      setLines((prev) => {
        const hit = prev.find((l) => l.code === line.code);
        if (hit) return prev.map((l) => (l.code === line.code ? { ...l, qty: l.qty + qty } : l));
        return [...prev, { ...line, qty }];
      }),
    setQty: (code, qty) =>
      setLines((prev) => (qty <= 0 ? prev.filter((l) => l.code !== code) : prev.map((l) => (l.code === code ? { ...l, qty } : l)))),
    clear: () => setLines([]),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart mimo CartProvider");
  return c;
}

export function CartButton() {
  const { count } = useCart();
  return (
    <a href="/objednavka" className="inline-flex items-center gap-2 h-11 px-4 rounded-full bg-white text-ink font-extrabold text-sm">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6" />
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
      </svg>
      Objednávka
      <span className="min-w-6 h-6 px-1.5 rounded-full bg-ink text-white text-xs inline-flex items-center justify-center">{count}</span>
    </a>
  );
}

export function AddToCart({ code, name, unit, withQty = false, compact = false }: { code: string; name: string; unit: string; withQty?: boolean; compact?: boolean }) {
  const { add, lines } = useCart();
  const [qty, setQty] = useState(1);
  const inCart = lines.find((l) => l.code === code)?.qty ?? 0;
  return (
    <div className="flex gap-2">
      {withQty && (
        <label className="flex items-center">
          <span className="sr-only">Množství</span>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
            className={`input text-center ${compact ? "w-16 h-10" : "w-20"}`}
            aria-label={`Množství: ${name}`}
          />
        </label>
      )}
      <button type="button" className={`btn flex-1 ${compact ? "h-10! px-3! text-sm whitespace-nowrap" : ""}`} onClick={() => add({ code, name, unit }, withQty ? qty : 1)}
        aria-label={compact ? `Přidat ${name} do objednávky` : undefined}>
        {compact ? (inCart ? `✓ ${inCart} · Přidat` : "Přidat") : inCart ? `V objednávce: ${inCart} (přidat)` : "Přidat do objednávky"}
      </button>
    </div>
  );
}
