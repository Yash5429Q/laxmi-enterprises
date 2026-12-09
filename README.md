# LAXMI ENTERPRISES — v0.2.2 inventory removal preview

Traditional maroon, cream and gold non-GST billing and inventory PWA. Based on the uploaded source archive at commit `9948785`. This increment migrates the dashboard to React and extracts typed storage and checkout services. Other screens still use the legacy controller. The local browser storage key `laxmi-v1` is unchanged.

## Run (Node.js 22 or 24)

```cmd
npm ci
npm run dev
```

Open http://localhost:5173. Stop any old server on port 5173 first. If an older interface appears, unregister the older service worker and reload without clearing business records. Back up demo records before updating.

## Local tests and build

The locally maintained `test-app.mjs` is intentionally excluded from Git and this source package. Keep your existing copy. With the dev server running in another terminal:

```cmd
npm test
npm run build
```

If necessary, install Chromium using `npx playwright install chromium`. Build output can be served with `npm run preview` after stopping the dev server. Offline and physical printer testing are still required.

## Inventory removal

Delete in Products or Inventory archives a product after confirmation. Archived items are excluded from both billing layouts, barcode lookup, active inventory, new purchases and low-stock alerts. Restore from Discontinued products. Remaining stock stays recorded and included in inventory valuation; prior invoices, returns and purchase records are preserved. The same barcode remains reserved until restoration.

## Changes

- `src/App.tsx`: separate React application shell.
- `src/pages/Dashboard.tsx`: React dashboard with existing metrics, actions, charts and recent bills; mounts/unmounts independently of legacy screens.
- `src/components/DashboardParts.tsx`: reusable metrics, buttons, panels and tables.
- `src/types/index.ts`: shared data models for products, bills, customers, suppliers, inventory, expenses and settings.
- `src/services/storage.ts`: centralized local storage access, preserving the existing schema and key.
- `src/services/billing.ts`: typed totals, outstanding balance and checkout validation for stock, pack conversion and payment amounts.
- Existing billing and inventory interfaces, invoice templates, and PWA assets retained.
- Corrected accidental duplicate text in the ZIP ignore rule.

## Verification and limitations

The legacy JavaScript syntax and dependency-free TypeScript domain modules were checked for this increment. The complete Vite build and Playwright browser suite have not been executed for this increment because required npm packages were unavailable locally. Run both before committing. The original 22 passing tests apply to v0.2.0, not this increment.

This remains a demo. Secure login, Supabase, Google Drive, multi-device and offline transaction synchronization, full React migration, full Hindi translation, batch expiry, cash refunds, native Excel export and camera barcode scanning are not implemented. Monthly returns remain attributed to the original sale month. Browser storage is not a secure or durable business database. Do not enter actual business data yet.
