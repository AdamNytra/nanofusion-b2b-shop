import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getViewer } from "@/lib/supabase/server";
import { fmtDate, getOrder, getSeller } from "@/lib/orders";
import { formatPrice, ORDER_STATUS, STATUS_FLOW_INVOICE, STATUS_FLOW_PROFORMA } from "@/lib/catalog";
import { issueProforma, setItemPrice, setOrderStatus } from "@/app/admin/actions";
import PrintButton from "./PrintButton";

// QR Platba (formát SPAYD) pro české bankovní aplikace
function spayd(iban: string, amount: number, vs: string, msg: string) {
  const clean = (s: string) => s.replace(/\*/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").slice(0, 60);
  return `SPD*1.0*ACC:${iban.replace(/\s/g, "")}*AM:${amount.toFixed(2)}*CC:CZK*X-VS:${vs}*MSG:${clean(msg)}`;
}

export default async function OrderDetail({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const viewer = await getViewer();
  if (!viewer.userId) redirect("/prihlaseni");
  const [order, seller] = await Promise.all([getOrder(number), getSeller()]);
  if (!order) notFound();

  const flow = order.payment_method === "invoice" ? STATUS_FLOW_INVOICE : STATUS_FLOW_PROFORMA;
  const stepIdx = flow.indexOf(order.status);
  const hasProforma = Boolean(order.proforma_number);
  const qr = hasProforma && seller?.iban && order.variable_symbol
    ? await QRCode.toDataURL(spayd(seller.iban, Number(order.total_gross), order.variable_symbol, `Proforma ${order.proforma_number}`), { margin: 1, width: 180 })
    : null;
  const c = order.companies;

  return (
    <div className="mx-auto max-w-[1000px] px-6 py-10 flex flex-col gap-6">
      <div className="no-print flex flex-wrap justify-between items-end gap-4">
        <div>
          <Link href="/ucet" className="text-sm underline text-muted">Zpět na objednávky</Link>
          <h1 className="h-display text-5xl mt-2">{order.kind === "quote" ? "Poptávka" : "Objednávka"} {order.number}</h1>
          <p className="text-muted mt-1">Vytvořeno {fmtDate(order.created_at)} · {ORDER_STATUS[order.status]}</p>
        </div>
        {hasProforma && <PrintButton />}
      </div>

      {order.kind === "order" && order.status !== "cancelled" && (
        <ol className="no-print grid gap-2 grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
          {flow.map((s, i) => (
            <li key={s} className={`rounded-2xl px-4 py-3 text-sm font-bold flex items-center gap-2 ${i <= stepIdx ? "bg-ink text-white" : "bg-card text-muted"}`}>
              <span className={`w-2.5 h-2.5 rounded-full ${i <= stepIdx ? "bg-orange" : "bg-[#C9CACC]"}`} />
              {ORDER_STATUS[s]}
            </li>
          ))}
        </ol>
      )}
      {order.tracking_number && <p className="no-print bg-card rounded-2xl p-4 font-bold">Číslo zásilky: {order.tracking_number}</p>}

      {viewer.isAdmin && (
        <div className="no-print bg-card rounded-[22px] p-5 flex flex-wrap gap-4 items-end">
          <div className="h-display text-xl w-full">Správa objednávky</div>
          {!hasProforma && order.payment_method === "proforma" && (
            <form action={issueProforma}>
              <input type="hidden" name="id" value={order.id} /><input type="hidden" name="number" value={order.number} />
              <button className="btn">Vystavit proformu</button>
            </form>
          )}
          <form action={setOrderStatus} className="flex flex-wrap gap-2 items-end">
            <input type="hidden" name="id" value={order.id} /><input type="hidden" name="number" value={order.number} />
            <label className="flex flex-col gap-1"><span className="label">Stav</span>
              <select name="status" defaultValue={order.status} className="input">
                {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
            <label className="flex flex-col gap-1"><span className="label">Číslo zásilky</span>
              <input name="tracking" defaultValue={order.tracking_number ?? ""} className="input" /></label>
            <button className="btn">Uložit</button>
          </form>
        </div>
      )}

      {/* Doklad: proforma faktura, nebo přehled objednávky */}
      <article className="bg-white rounded-[22px] p-8 print:p-0 print:rounded-none flex flex-col gap-6 text-[14px]">
        <header className="flex flex-wrap justify-between gap-4 border-b-4 border-orange pb-4">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-wide.svg" alt="NANOfusion" className="h-14 w-auto" />
          </div>
          <div className="text-right">
            <div className="h-display text-3xl">{hasProforma ? "Zálohová (proforma) faktura" : order.kind === "quote" ? "Poptávka" : "Objednávka"}</div>
            <div className="font-bold">{hasProforma ? `č. ${order.proforma_number}` : order.number}</div>
            {hasProforma && <div className="text-muted text-xs">Není daňový doklad</div>}
          </div>
        </header>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <div className="label mb-1">Dodavatel</div>
            {seller ? (
              <div className="leading-relaxed">
                <strong>{seller.name}</strong><br />
                {seller.street}{seller.street && <br />}{seller.zip} {seller.city}<br />
                {seller.ico && <>IČO: {seller.ico}<br /></>}
                {seller.dic && <>DIČ: {seller.dic}<br /></>}
                {!seller.vat_payer && <>Neplátce DPH<br /></>}
                {seller.phone} · {seller.web}
              </div>
            ) : <div className="text-muted">Údaje dodavatele nejsou vyplněné.</div>}
          </div>
          <div>
            <div className="label mb-1">Odběratel</div>
            {c && (
              <div className="leading-relaxed">
                <strong>{c.name}</strong><br />
                {c.street}{c.street && <br />}{c.zip} {c.city}{(c.zip || c.city) && <br />}
                IČO: {c.ico}{c.dic && <><br />DIČ: {c.dic}</>}
              </div>
            )}
            {order.shipping_address && <div className="mt-2"><span className="label">Doručit na:</span> {order.shipping_address}</div>}
          </div>
        </div>

        {hasProforma && (
          <dl className="grid gap-x-6 gap-y-1 grid-cols-2 sm:grid-cols-4 bg-surface rounded-2xl p-4 print:bg-white print:border print:border-line">
            <dt className="text-muted">Datum vystavení</dt><dd className="font-bold">{fmtDate(order.proforma_issued_at)}</dd>
            <dt className="text-muted">Splatnost</dt><dd className="font-bold">{fmtDate(order.proforma_due_date)}</dd>
            <dt className="text-muted">Číslo účtu</dt><dd className="font-bold">{seller?.bank_account ?? "[doplnit]"}</dd>
            <dt className="text-muted">Variabilní symbol</dt><dd className="font-bold">{order.variable_symbol}</dd>
            {seller?.iban && <><dt className="text-muted">IBAN</dt><dd className="font-bold col-span-3">{seller.iban}</dd></>}
          </dl>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="text-left text-muted border-b border-line">
              <tr><th className="py-2 pr-2">Kód</th><th className="py-2 pr-2">Položka</th><th className="py-2 pr-2 text-right">Množství</th><th className="py-2 pr-2 text-right">Cena/j. bez DPH</th><th className="py-2 pr-2 text-right">DPH</th><th className="py-2 text-right">Celkem bez DPH</th></tr>
            </thead>
            <tbody>
              {order.order_items.map((i) => (
                <tr key={i.id} className="border-b border-line">
                  <td className="py-2 pr-2 font-bold">{i.code}</td>
                  <td className="py-2 pr-2">{i.name}</td>
                  <td className="py-2 pr-2 text-right">{i.qty} {i.unit}</td>
                  <td className="py-2 pr-2 text-right">
                    {viewer.isAdmin && !hasProforma ? (
                      <form action={setItemPrice} className="no-print inline-flex gap-1 justify-end">
                        <input type="hidden" name="item" value={i.id} /><input type="hidden" name="number" value={order.number} />
                        <label className="sr-only" htmlFor={`p-${i.id}`}>Cena za jednotku</label>
                        <input id={`p-${i.id}`} name="price" defaultValue={i.unit_price ?? ""} inputMode="decimal" className="input w-24 text-right min-h-9" />
                        <button className="btn min-h-9 px-2 text-xs">OK</button>
                      </form>
                    ) : (formatPrice(i.unit_price) ?? "dle dohody")}
                  </td>
                  <td className="py-2 pr-2 text-right">{i.vat_rate} %</td>
                  <td className="py-2 text-right">{i.unit_price == null ? "" : formatPrice(i.unit_price * i.qty)}</td>
                </tr>
              ))}
              <tr className="border-b border-line">
                <td className="py-2 pr-2 font-bold">DOPRAVA</td>
                <td className="py-2 pr-2">Doprava{Number(order.weight_kg) > 0 ? ` (${Number(order.weight_kg).toLocaleString("cs-CZ")} kg)` : ""}{Number(order.shipping_net) === 0 ? ", zdarma" : ""}</td>
                <td className="py-2 pr-2 text-right">1</td>
                <td className="py-2 pr-2 text-right">{formatPrice(order.shipping_net)}</td>
                <td className="py-2 pr-2 text-right">{Number(order.shipping_vat) > 0 ? "21 %" : "0 %"}</td>
                <td className="py-2 text-right">{formatPrice(order.shipping_net)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap justify-between items-end gap-6">
          <div className="flex items-end gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {qr && <img src={qr} alt="QR kód pro platbu" width={140} height={140} />}
            {qr && <span className="text-xs text-muted max-w-[160px]">Naskenujte v bankovní aplikaci (QR Platba).</span>}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 min-w-[280px]">
            <dt className="text-muted">Celkem bez DPH</dt><dd className="text-right font-bold">{formatPrice(order.total_net)}</dd>
            <dt className="text-muted">DPH</dt><dd className="text-right font-bold">{formatPrice(order.total_vat)}</dd>
            <dt className="text-ink font-extrabold text-lg">{hasProforma ? "K úhradě" : "Celkem s DPH"}</dt>
            <dd className="text-right font-extrabold text-lg text-ink">{formatPrice(order.total_gross)}</dd>
          </dl>
        </div>
        {order.note && <p className="text-muted"><span className="label">Poznámka:</span> {order.note}</p>}
        {order.kind === "order" && !hasProforma && order.payment_method === "proforma" && (
          <p className="no-print bg-surface rounded-2xl p-4">Proformu doplníme, jakmile potvrdíme ceny všech položek.</p>
        )}
        {order.payment_method === "invoice" && (
          <p className="bg-surface rounded-2xl p-4">Nákup na fakturu se splatností. Fakturu vystavíme při odeslání zboží.</p>
        )}
      </article>
    </div>
  );
}
