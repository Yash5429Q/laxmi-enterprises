# v0.6.0 Preview 4 — Phase 2 and Phase 3

## Install
This patch is relative to the Phase 1 cumulative update **plus** the separate trade-factor fix. Stop the preview server, export any pending offline checkouts, download a backup and extract this archive into the existing project root. Replace the listed files; preserve `.git`, `.env.local` and local test scripts. No new dependencies or Supabase migrations are required. Do not delete cloud or Drive data.

Set `VITE_DATA_MODE=demo` in `.env.local` while testing. Run `npm run build` and `npm run preview` (use `npm install` first only if dependencies are not installed). Open `http://localhost:5173`.

## New billing workflow
One table layout replaces the POS/Table switch. Select customer and payment, filter by company/category, search the catalogue, and click Add. Search supports arrow keys and Enter. F2 focuses search, F4 focuses customer, and F6 focuses the first scheme input. Enter CLD and pieces; the inputs normalize on blur. Stock and scheme errors block preview and save. Trade margin is read-only; scheme can be percentage or fixed rupees per piece. A sticky summary shows subtotal, round-off and final payable. On small displays, scroll the item table horizontally.

## Fixed invoice format
Traditional A4 is now the single exposed print/PDF format. Template and paper-size selectors are removed from the UI; saved legacy settings are left intact for backup compatibility. The table has Sl No., Item Name, Qty (Pcs), MRP, Margin, Scheme and Total. Qty is total pieces; MRP is per piece. The margin column shows the saved factor on new bills and the original percent/amount on legacy bills. Product size is included where present. Each line total uses the saved quantity and rate. Unused rows are blank; the final page has totals, round-off, paid, returns and due. Long invoices paginate and repeat headings. The same canvas renderer is used for preview, printing, direct PDF, sharing and Drive. Canvas PDFs are raster images; device font support can affect glyph appearance. Old uploaded Drive files are not overwritten and saved transaction values are not recalculated.

## Local tests
Extract the separate local-test ZIP into the project root. With demo preview running, execute `node test-invoice-layout.mjs` and `node test-phase23.mjs`. The browser tests use isolated local demo data, not your real business records. Existing scripts which select POS/Table, templates, 58/80 mm paper or inspect invoice DOM text are outdated and need updating; do not treat those selector failures as financial regressions. Inspect the generated screenshots and downloaded A4 PDF in `test-results/`. The renderer remains raster-based.

Manual checks: create a product with MRP 100, purchase 75, margin factor 1.1, 10 pieces per CLD, stock >= 26, and future expiry. Add it to a bill, enter 26 pieces and 5% scheme. Expected 2 CLD + 6 pieces, trade price 90.90, net rate 86.35, subtotal 2245.10, round-off -0.10, payable 2245. Check the invoice with multiple products, print preview, PDF download, and a large order. Verify that company and category filters operate together and an excessive quantity is blocked. Check the layout on your actual desktop and phone.

After testing, restore cloud mode and rebuild. Verify cloud persistence, offline sync, automatic Drive upload and historical invoice totals. Do not push until these checks pass. The existing backend validation and backup/restore limitations remain unchanged.
