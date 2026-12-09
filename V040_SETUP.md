# LAXMI ENTERPRISES v0.4.0 — setup and verification

Apply only the changed files over the committed v0.3.0 project. Preserve `.git`, `.env.local` and the local `test-app.mjs`. No source files need deletion and no Supabase migration is required. Back up test data before upgrading.

## Install and build

1. Stop Vite. Run `npm install` (required to update package-lock.json; the prior lockfile is intentionally not distributed with this patch), then `npm run build` and `npm run preview`.
2. If the old app is still served, unregister the previous service worker in browser DevTools → Application → Service Workers and reload (do **not** clear local storage or IndexedDB). Build after any environment changes.
3. For regression tests, set `VITE_DATA_MODE=demo`, build/preview, run `npm test` and the separately distributed local `node test-v040.mjs`. Switch back to `cloud`, rebuild and preview before cloud testing. Do not publish a demo build as the live application.

## Google Drive (optional until configured)

1. Open https://console.cloud.google.com/ and select or create a Google Cloud project for LAXMI ENTERPRISES. This is separate from Supabase.
2. Enable Google Drive API (APIs & Services → Library).
3. Under Google Auth Platform, configure Branding (app name, support/developer email), Audience (External unless using an eligible internal Workspace organization), and add your own Google account as a test user if in Testing status. In Data Access, select the `https://www.googleapis.com/auth/drive.file` scope. Do not request full Drive access.
4. Clients → Create client → Web application. Add `http://localhost:5173` under Authorized JavaScript origins. Add the actual HTTPS deployment origin when deployed. No redirect URI or client secret is required for this browser token flow.
5. Copy the OAuth **client ID** (ends `.apps.googleusercontent.com`) into your existing `.env.local`:

   ```ini
   VITE_GOOGLE_CLIENT_ID=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
   ```

   Keep existing cloud settings. Do not paste a Google client secret into the frontend. Rebuild/restart.
6. Sign in to LAXMI ENTERPRISES → Backup & Google Drive → Connect Google Drive. Choose the intended business Google account. Enable automatic upload of newly confirmed invoices if desired. Verify uploaded PDF/JSON files in the `LAXMI ENTERPRISES` folder on that account.
7. Drive tokens stay in memory and expire. Reconnect after reload/sign-out/expiration. Upload missing invoices from Sales History → View → Upload to Drive. A Drive failure does not undo a confirmed sale. Upload deduplication uses app-private properties and is best-effort (simultaneous uploads from independent browsers may duplicate files). Existing PDF uploads are not overwritten if a payment/return changes a bill; download an updated copy manually. There is no scheduled background backup or upload worker. Backup restoration remains restricted in an initialized cloud workspace.

## Documents

- Invoice preview: Download PDF (three color styles; A4 and 58/80mm fixed-length pages with pagination). Raster PDF uses the browser's system fonts, including Hindi where installed; check readability and printer scaling. Print / Save PDF remains available for the original HTML layout.
- Share PDF: on supported browsers prepare the file, then click again to open the native share sheet. Choose WhatsApp if installed and available. Otherwise the PDF is downloaded for manual attachment. Share text still works independently.
- Reports → Export Excel: actual XLSX workbook with Sales, Sale items, Inventory, Expenses and Purchases sheets. Monetary cells remain numeric. The existing CSV export is unchanged.

## Pending checkout and cloud conflict behavior

Use Chrome/Edge on localhost or HTTPS. Open/authenticate the cloud workspace **while online** before disconnecting. An offline cold start or new login is not supported. Queue data is owner/project scoped in IndexedDB and may contain private customer/transaction data; use a trusted business device. Closing the app does not intentionally delete a queue, but clearing site data/browser storage can lose it.

- Offline, use Create Bill → Save bill and confirm pending checkout. Multiple checkouts are supported; the billing catalogue reserves quantities from earlier queued bills. The dashboard, inventory and history show only confirmed records. Other business mutations are blocked offline or while a pending queue is unresolved. Do not hand out a finalized invoice for a pending checkout.
- Upon reconnecting with the app open, the queue syncs against the original cloud revision in one atomic commit. If the app was closed, reopen it online and sign in to resume. The existing Supabase revision check is the final concurrency guard. Already committed bill IDs are recognized after a lost response, so the queue is not blindly replayed.
- If another device changed the cloud revision, pending bills stay local; the app does not merge or overwrite newer records. Export pending records, inspect actual cloud sales and stock, then explicitly discard and re-enter only transactions that still need recording. This is conservative conflict handling, not automatic per-record merge. Never silently discard a real transaction.
- The app does not queue a normal online request with an uncertain outcome; refresh and review existing records first. Web Locks serialize local queue changes and BroadcastChannel notifies other tabs. Other devices can still cause a revision conflict. The database is still the v0.3 JSONB snapshot design; server-side validation and full security review remain required.

## Cloud manual verification with sample data only

1. Login online, add a test product with stock 20 at Rs 150. Open another authenticated browser profile for observation.
2. Disconnect the first browser/device (or use DevTools network Offline). Save two separate checkouts of 2 and 3 units. Confirm pending count 2, local billing stock 15, and no finalized invoice or server sale yet. Try to sell 16 units: it must be rejected. Verify unrelated stock/expense edits are blocked.
3. Reconnect without editing from the other device. Confirm 2 bills appear in cloud Sales History, total Rs 750 and stock 15. Refresh both browsers; ensure no duplicate bills. Repeat with a queued checkout, close app, and reopen online to confirm recovery.
4. Conflict: start another offline checkout; on the second profile update a product or save a bill. Reconnect first profile. Pending checkout must remain, with a conflict message; cloud revision/data must not be overwritten. Export pending record and reconcile before discarding. Do not use real transactions for this exercise.
5. Connect Drive with your intended account and enable automatic invoice uploads. Save a fresh bill; confirm the Drive PDF is correct. Retry the same bill manually and verify the existing file is found. Upload a JSON backup and inspect it privately. Test disconnected/expired Drive; the sale must still be saved in cloud and missing PDF must be recoverable from Sales History.
6. Download PDFs for all paper sizes and all styles, including a long bill and Hindi names. Open in a PDF viewer, check totals and dimensions, test physical printer. Open XLSX in Excel and check numeric totals. Test native mobile share/fallback and logout.
7. Check RLS from a non-owner session and anonymous requests; check unauthorized RPC calls fail; check two simultaneous online checkouts cannot both commit the same revision. These security checks are required before real business use.

## Git

`git check-ignore -v .env.local test-app.mjs test-v040.mjs` should show ignore rules. Keep test outputs local. Commit regenerated package-lock.json along with the changed source only after verification. Keep main unchanged.
