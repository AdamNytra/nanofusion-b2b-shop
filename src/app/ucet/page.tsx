import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { formatPrice, ORDER_STATUS } from "@/lib/catalog";
import { fmtDate } from "@/lib/orders";

export default async function AccountPage() {
  const viewer = await getViewer();
  if (!viewer.userId) redirect("/prihlaseni");
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("number, kind, status, total_net, created_at, proforma_number")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-10">
      <h1 className="h-display text-5xl mb-2">{viewer.companyName ?? "Můj účet"}</h1>
      <p className="text-muted mb-6">{viewer.email}{!viewer.approved && " · účet čeká na ověření"}</p>
      <h2 className="h-display text-3xl mb-3">Objednávky a poptávky</h2>
      {!orders?.length ? (
        <p className="bg-card rounded-2xl p-6 text-muted">Zatím žádné objednávky.</p>
      ) : (
        <div className="overflow-x-auto bg-card rounded-[22px]">
          <table className="w-full text-sm">
            <thead className="text-left text-muted">
              <tr><th className="p-3">Číslo</th><th className="p-3">Datum</th><th className="p-3">Typ</th><th className="p-3">Stav</th><th className="p-3 text-right">Bez DPH</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.number} className="border-t border-line">
                  <td className="p-3 font-bold"><Link href={`/ucet/${o.number}`} className="underline">{o.number}</Link></td>
                  <td className="p-3">{fmtDate(o.created_at)}</td>
                  <td className="p-3">{o.kind === "quote" ? "Poptávka" : "Objednávka"}</td>
                  <td className="p-3">{ORDER_STATUS[o.status] ?? o.status}</td>
                  <td className="p-3 text-right">{formatPrice(o.total_net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
