# NANOfusion B2B obchod

Velkoobchod pro firmy: vysokotlaké čističe, čerpadla, nanášení chemie, čisticí chemie, impregnace, barvy na střechy a příslušenství.
Next.js 16 (App Router) + Supabase (databáze, přihlášení) + hosting Vercel.

## Jak obchod funguje

1. Firma se zaregistruje (IČO). Správce ji v **/admin** schválí, přiřadí ceník a způsob platby.
2. Schválená firma vidí své ceny (bez DPH) a pošle objednávku nebo poptávku.
3. **Platba předem:** k objednávce se hned vystaví zálohová (proforma) faktura s QR platbou.
   Pokud některá položka nemá cenu, správce ji doplní a proformu vystaví ručně.
4. Po zaplacení správce přepne stav na *Zaplaceno*, objedná zboží u dodavatele (*Objednáno u dodavatele*) a odešle (*Odesláno* + číslo zásilky).
5. **Ověření klienti na fakturu:** u firmy nastavte „Faktura se splatností“ (výchozí 14 dní). Proforma se nevystavuje.

Stavy: Přijatá → Proforma vystavena → Zaplaceno → Objednáno u dodavatele → Odesláno (u faktury: → Vyfakturováno).

## Spuštění

```bash
cp .env.example .env.local   # doplňte URL a publishable key ze Supabase
npm install
npm run dev
```

Databáze: spusťte `supabase/migrations/20261219000000_init.sql` v Supabase (SQL editor nebo `supabase db push`).
Prvního správce nastavíte v SQL: `update profiles set role = 'admin' where id = (select id from auth.users where email = 'vas@email.cz');`

Údaje prodávajícího pro proformy (název, IČO, DIČ, účet, IBAN) vyplňte v tabulce `seller_settings`.

## Import produktů z ceníku

Vzor sloupců je v `scripts/produkty-vzor.csv`. Kategorie (`category_slug`): vysokotlake-cistice, cerpadla, nanaseni-chemie,
cistici-chemie, impregnace, barvy-na-strechy, prislusenstvi. Použití (`surfaces`): strechy|fasady|dlazby.

```bash
SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/import-products.mjs cenik.csv
```

Sloupce `supplier` a `supplier_code` jsou interní a zákazník je nevidí.

## Bezpečnost

- Ceny (`base_price`) nejsou čitelné přímo; počítají se na serveru funkcí `price_for` jen pro schválené firmy.
- Objednávku zakládá funkce `submit_order`, která si ceny dopočítá sama (klient je nemůže podvrhnout).
- Stav objednávek mění jen správce (`set_order_status`, `issue_proforma`, `set_item_price`).
