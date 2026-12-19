import Link from "next/link";

const LINKS = [
  ["/admin", "Objednávky a firmy"],
  ["/admin/produkty", "Produkty"],
  ["/admin/obsah", "Obrázky webu"],
] as const;

export default function AdminNav({ current }: { current: string }) {
  return (
    <nav aria-label="Správa" className="flex flex-wrap gap-2">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={current === href ? "page" : undefined}
          className={`h-10 px-4 rounded-full text-sm font-bold inline-flex items-center border ${current === href ? "bg-ink text-white border-ink" : "bg-white border-[#C9CACC]"}`}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
