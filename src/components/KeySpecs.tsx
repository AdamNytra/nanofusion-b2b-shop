import type { Product } from "@/lib/catalog";

// Hlavní parametry k obrázku (u myček tlak a průtok)
export function keySpecs(p: Pick<Product, "params">): { label: string; value: string }[] {
  const get = (re: RegExp) => p.params?.find((x) => re.test(x.k))?.v;
  const out: { label: string; value: string }[] = [];
  const tlak = get(/tlak/i);
  if (tlak) out.push({ label: "Tlak", value: tlak.replace(/^\s*\d+\s*[–-]\s*/, "max. ") });
  const prutok = get(/průtok/i);
  if (prutok) out.push({ label: "Průtok", value: prutok });
  const palivo = get(/^palivo/i);
  if (palivo) out.push({ label: "Palivo", value: palivo });
  return out;
}

export default function KeySpecs({ p, size = "md", overlay = false }: { p: Pick<Product, "params">; size?: "sm" | "md" | "lg"; overlay?: boolean }) {
  const specs = keySpecs(p);
  if (specs.length === 0) return null;
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : size === "lg" ? "px-3.5 py-1.5 text-base" : "px-2.5 py-1 text-[13px]";
  return (
    <div className={`flex flex-wrap gap-1.5 ${overlay ? "absolute left-2.5 bottom-2.5 right-2.5" : ""}`}>
      {specs.map((s) => (
        <span key={s.label} className={`inline-flex items-baseline gap-1.5 whitespace-nowrap rounded-full bg-ink text-white font-extrabold tabular-nums ${pad}`}>
          <span className="font-bold text-orange">{s.label}</span>
          {s.value}
        </span>
      ))}
    </div>
  );
}
