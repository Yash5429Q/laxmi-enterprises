# LAXMI ENTERPRISES — v0.2.0 migration preview

Incremental React/TypeScript migration of the v0.1.0 prototype. React owns the application shell; the existing JavaScript business engine owns its navigation/content/modal DOM. Existing local storage key `laxmi-v1` is unchanged. This is not a complete React rewrite or a production application.

## Run (Node.js 22 or 24)

```cmd
npm install
npm run dev
```

Open http://localhost:5173. Stop any old server on port 5173 first. If the old prototype still appears, open Chrome DevTools > Application > Service Workers > Unregister, then reload. Do not clear site data if retaining existing demo records.

## Tests

```cmd
npx playwright install chromium
npm test
npm run build
```

Keep the dev server running in another terminal during `npm test`. The copied corrected 22-test suite uses isolated browser contexts. New UI features are not fully covered. Production offline behavior can be checked after `npm run build`, stopping the dev server, and running `npm run preview`. Service worker is registered only in production; actual offline and printer testing remain pending.

## Changes

- React shell and Vite project; typed dashboard calculations.
- Today's and current-month revenue, estimated current-month profit, inventory valuation, expenses, outstanding balances; 7-day chart based on stored records, not invented figures.
- Dashboard quick actions, category filter in both billing layouts, F2/F4/F6 focus shortcuts, Escape to close dialogs, contrast and responsive layout adjustments.
- Preserved existing local data model, non-GST billing, invoice templates, print CSS, demo stock and payments, and corrected regression script.
- Build-time service worker generation for bundled production assets. No cloud sync/authentication yet.

## Limitations

Full component migration, complete Hindi localization, camera barcode scanner, batch expiry, refunds, native Excel, secure login, Supabase and Google Drive are pending. Monthly return values are attributed to the original sale month (existing data lacks return timestamps). Data is demo-only. Source syntax, TypeScript analytics and six calculation assertions were checked; dependency installation, full build and Playwright execution were blocked by unavailable npm registry in the authoring environment.
