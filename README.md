# LAXMI ENTERPRISES — UI prototype v0.1

## Run on Windows
1. Extract the ZIP.
2. Open PowerShell in the LaxmiEnterprises folder (the folder containing package.json).
3. Install Node.js 18+ if not already installed.
4. Run `npm run dev` (no npm install needed).
5. Open http://localhost:5173 in Chrome or Edge. Stop with Ctrl+C.

Alternative: `python -m http.server 5173`.

For mobile layout use browser developer tools. On a phone on the same Wi-Fi, open the PC's LAN IP on port 5173, if firewall allows. Full PWA installation/offline service worker on phones requires HTTPS; localhost is allowed for development. No real data is shared between devices.

## Review
- Traditional cream/maroon/gold UI, symbolic lotus logo, light/dark mode.
- 13 navigation destinations, realistic sample products and expense.
- POS and editable table billing, product search, keyboard scanner barcode input (sample barcodes 89010001–89010006), pack conversion, bill preview/save, local stock updates.
- Three invoice templates, A4/58/80 mm browser print and Save as PDF. Thermal printer settings and actual paper feed require hardware testing.
- Product editing, stock adjustments, customers, suppliers, purchases, expenses, partial payments, local reports, CSV, JSON backup and restore.
- Local browser storage only; clearing site data removes records. Use sample data only. JSON backups are not encrypted.
- Returns limited to unpaid balance adjustments, no cash refunds. Expiry is a single date per product, not batch-level. Profit is an illustrative moving-average cost estimate. WhatsApp shares bill text, not PDF attachment. Hindi is partial navigation translation. No secure login, camera scanning, XLSX export, cloud sync, Google Drive OAuth, or production-grade ledger yet.
- No GST fields or calculations.

This dependency-free HTML/CSS/JavaScript prototype intentionally uses no React build step. Production React/TypeScript, Supabase and Google Drive are planned after visual review. The reference SimpleBill.jsx was inspected for the editable row, suggestion and browser print concepts; no original project files were altered.
