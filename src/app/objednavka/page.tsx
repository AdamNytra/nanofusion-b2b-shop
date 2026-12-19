import { getViewer } from "@/lib/supabase/server";
import CartView from "./CartView";
import QuickOrder from "@/components/QuickOrder";

export default async function OrderPage() {
  const viewer = await getViewer();
  return (
    <div className="mx-auto max-w-[1100px] px-6 py-10 grid gap-8 lg:grid-cols-[1fr_360px] items-start">
      <div>
        <h1 className="h-display text-5xl mb-6">Vaše objednávka</h1>
        <CartView loggedIn={Boolean(viewer.userId)} approved={viewer.approved || viewer.isAdmin} />
      </div>
      <aside className="flex flex-col gap-4">
        <QuickOrder />
        <div className="bg-card rounded-[22px] p-5 text-sm leading-relaxed">
          <div className="h-display text-[22px] mb-2">Jak to probíhá</div>
          <ol className="list-decimal pl-5 flex flex-col gap-1">
            <li>Odešlete objednávku.</li>
            <li>Obratem dostanete proforma fakturu.</li>
            <li>Po zaplacení zboží objednáme u dodavatele.</li>
            <li>Odešleme vám ho a pošleme číslo zásilky.</li>
          </ol>
          <p className="mt-2 text-muted">Ověření partneři nakupují na fakturu se splatností 14 dní.</p>
        </div>
      </aside>
    </div>
  );
}
