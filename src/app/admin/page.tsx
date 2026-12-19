import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { formatPrice, ORDER_STATUS } from "@/lib/catalog";
import { fmtDate } from "@/lib/orders";
import { updateCompany } from "./actions";
import AdminNav from "@/components/AdminNav";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ stav?: string }> }) {
  const viewer = await getViewer();
  if (!viewer.isAdmin) redirect("/");
  const { stav } = await searchParams;
  const supabase = await createClient();
  let oq = supabase.from("orders").select("id, number, kind, status, total_net, created_at, payment_method, companies(name)")
    .order("created_at", { ascending: false }).limit(200);
  if (stav) oq = oq.eq("status", stav);
  const [{ data: orders }, { data: companies }, { data: lists }] = await Promise.all([
    oq,
    supabase.from("companies").select("*").order("approved").order("created_at", { ascending: false }).limit(200),
    supabase.from("price_lists").select("id, name").order("name"),
  ]);

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <h1 className="h-display text-5xl">Správa obchodu</h1>
        <AdminNav current="/admin" />
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2 items-center">
          <h2 className="h-display text-3xl mr-4">Objednávky</h2>
          {[["", "Vše"], ...Object.entries(ORDER_STATUS)].map(([k, v]) => (
            <Link key={k || "all"} href={k ? `/admin?stav=${k}` : "/admin"}
              className={`h-9 px-3 rounded-full text-sm font-bold border inline-flex items-center ${(stav ?? "") === k ? "bg-ink text-white border-ink" : "bg-white border-[#C9CACC]"}`}>{v}</Link>
          ))}
        </div>
        <div className="overflow-x-auto bg-card rounded-[22px]">
          <table className="w-full text-sm">
            <thead className="text-left text-muted"><tr><th className="p-3">Číslo</th><th className="p-3">Firma</th><th className="p-3">Datum</th><th className="p-3">Typ</th><th className="p-3">Platba</th><th className="p-3">Stav</th><th className="p-3 text-right">Bez DPH</th></tr></thead>
            <tbody>
              {(orders ?? []).map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className="p-3 font-bold"><Link className="underline" href={`/ucet/${o.number}`}>{o.number}</Link></td>
                  <td className="p-3">{(o.companies as unknown as { name: string } | null)?.name}</td>
                  <td className="p-3">{fmtDate(o.created_at)}</td>
                  <td className="p-3">{o.kind === "quote" ? "Poptávka" : "Objednávka"}</td>
                  <td className="p-3">{o.payment_method === "invoice" ? "Faktura" : "Proforma"}</td>
                  <td className="p-3">{ORDER_STATUS[o.status]}</td>
                  <td className="p-3 text-right">{formatPrice(o.total_net)}</td>
                </tr>
              ))}
              {!orders?.length && <tr><td className="p-3 text-muted" colSpan={7}>Žádné objednávky.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="h-display text-3xl">Firmy</h2>
        <div className="flex flex-col gap-2">
          {(companies ?? []).map((c) => (
            <form key={c.id} action={updateCompany} className="bg-card rounded-2xl p-4 flex flex-wrap gap-4 items-end">
              <input type="hidden" name="id" value={c.id} />
              <div className="flex-[1_1_220px]">
                <div className="font-extrabold text-ink">{c.name}</div>
                <div className="text-sm text-muted">IČO {c.ico}{c.city ? ` · ${c.city}` : ""} · {fmtDate(c.created_at)}</div>
              </div>
              <label className="flex items-center gap-2 font-bold text-sm min-h-11"><input type="checkbox" name="approved" defaultChecked={c.approved} className="w-5 h-5" /> Schváleno</label>
              <label className="flex flex-col gap-1"><span className="label">Platba</span>
                <select name="payment_method" defaultValue={c.payment_method} className="input">
                  <option value="proforma">Proforma předem</option><option value="invoice">Faktura se splatností</option>
                </select></label>
              <label className="flex flex-col gap-1"><span className="label">Splatnost (dny)</span>
                <input name="payment_terms_days" type="number" min={0} defaultValue={c.payment_terms_days} className="input w-24" /></label>
              <label className="flex flex-col gap-1"><span className="label">Ceník</span>
                <select name="price_list_id" defaultValue={c.price_list_id ?? ""} className="input">
                  <option value="">Základní ceny</option>
                  {(lists ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select></label>
              <button className="btn">Uložit</button>
            </form>
          ))}
          {!companies?.length && <p className="text-muted">Zatím žádné registrace.</p>}
        </div>
      </section>
    </div>
  );
}
