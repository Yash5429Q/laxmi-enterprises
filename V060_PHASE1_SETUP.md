# v0.6.0 Preview 3 — Phase 1
Cumulative changed files relative to committed v0.5.0 Company Edition. Apply over that version or either v0.6 preview. Back up business records and export/resolve pending checkouts before upgrading. Do not reset the cloud or Drive yet. Existing demo packaging is read as pack × setsPerCarton; editing saves one CLD factor. Old invoices retain stored totals. Old pending checkouts may require manual review/export if pricing or packaging differs.

- Category selection and creation, MRP before purchase price, CLD/piece only, automatic normalization on leaving quantity fields. No minimum shelf-life input; expired and today-expiring batches remain blocked.
- Percentage TM = truncate(MRP / (1 + TM/100), 2). Fixed TM subtracts rupees per piece. Scheme applies to truncated trade price; truncate final unit rate to two decimals. Final invoice total rounds half up to whole rupees. Round-off is stored separately. No combined discount option.
- Layout redesign of billing and PDF is deferred. Existing screens receive the minimum changes necessary to show correct quantities and totals. Paid cash refunds remain unsupported; supplier/damage operations use piece quantities. No new SQL or Drive configuration.

## Local verification
Use demo mode in .env.local; npm install, npm audit, npm audit --omit=dev, npm run build, npm run preview. In a second CMD run node test-phase1.mjs (separate test ZIP). Existing 41 browser tests target earlier fields and must be adapted before treating them as a release gate.
Create a product with MRP 100, purchase price 75, percentage TM 10, pieces per CLD 10 and opening 26 pieces; verify 2 CLD + 6 pieces and trade price 90.90. Add a second batch with different expiry. Bill 26 eligible pieces with 5% scheme; rate 86.35, subtotal 2245.10, round-off -0.10, payable 2245. Verify credit, stock, PDF and backup. Check 1.49 → 1 and 1.50 → 2 using test products. Verify expiry blocking and offline recovery. Test fresh category creation, reuse and refresh. Restore cloud mode only after demo validation; use sample records.

Source syntax and domain checks only; no full build or browser/cloud tests performed in packaging environment. Do not commit as production-ready until validated.
