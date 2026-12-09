# LAXMI ENTERPRISES — v0.2.5 migration preview

Traditional maroon, cream and gold non-GST billing and inventory application. This combined migration replaces the legacy DOM controller with React pages, forms and navigation, retaining the TypeScript storage, billing, product and analytics services. The local storage key `laxmi-v1` is unchanged.

## Run (Node.js 22 or 24)

```cmd
npm ci
npm run dev
```

Open http://localhost:5173. Stop old servers first. Back up local demo records before updating. If an older interface appears, unregister the older service worker and reload without clearing local storage.

## Local regression testing

The local `test-app.mjs` is intentionally excluded from Git. Retain your copy. Run `npm run build`, stop the dev server, and run `npm run preview`. In a second terminal run `npm test`. If needed, install Chromium using `npx playwright install chromium`.

## Inventory removal

Delete in Products or Inventory archives a product after confirmation. Archived items are excluded from both billing layouts, barcode lookup, active inventory, new purchases and low-stock alerts. Restore from Discontinued products. Remaining stock remains included in inventory valuation; prior invoices, returns and purchases are preserved. Barcodes remain reserved.

## Architecture

- `src/Workspace.jsx`: React application state, navigation, transaction actions and dialog orchestration.
- `src/pages/Billing.jsx`: controlled cart, POS and table layouts, product filtering and checkout.
- `src/pages/BusinessPages.jsx`: products, inventory, sales, purchases, customers, suppliers, expenses, reports, backup and settings.
- `src/components/BusinessDialog.jsx`: React forms for business operations.
- `src/components/Invoice.jsx`: invoice preview, print layout and template selection.
- `src/pages/Dashboard.tsx`: React dashboard.
- `src/services/`: typed storage, billing and archive operations.

The React UI migration uses JSX with existing TypeScript domain services. Full TypeScript conversion of UI components is not part of this increment. The old `src/legacy.js` is no longer imported and should be removed after regression testing. No new dependencies are introduced.

## Verification and limitations

This is a migration preview, not a production release. Full build and browser regression tests must be run locally. Secure login, Supabase, Google Drive, multi-device and offline transaction synchronization, full Hindi translation, batch expiry, cash refunds, native Excel export and camera barcode scanning remain pending. Monthly returns remain attributed to the original sale month. Browser storage is not a secure or durable business database. Do not enter actual business data yet. Offline caching and physical printing need separate tests.

## v0.3.0 — Cloud integration preview

Cloud mode is opt-in. Existing local demo mode is retained for the local 31-test suite. Run `npm install` to update the lockfile with the Supabase SDK; use Node 22+.

1. Create a Supabase project, then create one admin email/password in Authentication > Users. Disable public signup in Auth settings. Run `supabase/setup.sql` in SQL Editor and separately run the commented INSERT with the actual admin UUID. Never use a service-role/secret key in the browser.
2. Copy `.env.example` to `.env.local`; set `VITE_DATA_MODE=cloud`, the project URL and publishable/legacy anon key. Rebuild. Sign in with the same administrator account on each device. Deploy only the cloud-mode build for business use over HTTPS.
3. Start empty or explicitly import a JSON backup from the local demo. Review backups carefully: the existing sample data is not real business data. Import is only allowed while the cloud row is empty via the UI. Use Backup to export a cloud snapshot; no destructive cloud restore UI yet.
4. Online writes use an atomic revision-checked snapshot RPC. A stale transaction is rejected, not merged or silently overwritten. On an unconfirmed save, refresh and check history before retrying. Other devices receive updates via Realtime and five-second polling while idle; drafts/dialogs/settings pause background refresh. Use Refresh cloud to discard stale drafts and load the latest state. Cloud mode does not store the business snapshot in LocalStorage or accept offline writes.
5. This is a single-admin preview using one JSONB snapshot per owner, not a normalized accounting database. Domain validation is primarily client-side; authenticated owners are trusted. Row-level authorization and revision checks are server-side. No offline sync, server-side line-item accounting validation, automated cloud recovery, Google Drive integration or production security certification yet. Snapshot size is capped at about 5 MB of stored JSONB; move to normalized transaction tables before large-scale use.
6. Test local demo mode with `VITE_DATA_MODE=demo` in `.env.local`, build, preview, then `npm test` (local script not tracked). For cloud testing, switch to cloud, rebuild and use two browser profiles. Check login/logout, unauthenticated access, cross-device stock updates, simultaneous saves (one must fail), archived products, credit payments, and disconnect/reconnect. Do not use real business data until these checks pass.


## v0.4.0 — Documents, Drive and pending offline checkout

See `V040_SETUP.md` for setup, safeguards and test instructions. Run `npm install` to regenerate the lockfile for the new PDF and Excel dependencies. No new Supabase SQL is required for this preview.
