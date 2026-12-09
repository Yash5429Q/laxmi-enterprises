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
