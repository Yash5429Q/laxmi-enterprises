# v0.5.0-preview.1 — persistent Drive integration

Development checkpoint only. The existing workspace table and existing bills are unchanged. Do not use real business records until live security and financial tests pass. Export a private local JSON backup before upgrading. Resolve/export all pending offline checkouts before closing their browser session.

## What is implemented
- Google GIS popup authorization-code flow, authenticated Edge Function, encrypted refresh tokens in a service-role-only table, persistent automatic upload preference.
- Server-side access token renewal on each actual upload. Browser never receives Google access/refresh tokens or the client secret.
- Polling every 30 seconds while an authenticated app is open and online; server checks confirmed bills, retries up to five missing PDFs per poll, and attempts one UTC-day backup. Existing v0.4.0 invoices with matching Drive appProperties are adopted rather than copied. New file IDs are reserved in Postgres before Drive creation; retries use the same ID.
- New files go into LAXMI ENTERPRISES/Invoices/YYYY/MM and Business Backups. Older PDFs remain in their original locations. Existing invoices are not overwritten. PDF header/border improved, but not full preview parity.
- Not included: unattended scheduling with browser closed, new offline reconciliation UI, barcode scanner/labels, full Hindi translation, advanced inventory/analytics, full PDF table redesign. No production claims.

## 1. Apply the changed files
Stop Vite. Extract into the existing root; preserve .env.local, .git and local tests. Run `npm install` (no new frontend dependencies). The existing lockfile is included with version metadata updated.

## 2. Add database tables
In Supabase SQL Editor run the entire `supabase/drive.sql` once. Do not rerun setup.sql or recreate the workspace. Tables laxmi_drive_connection and laxmi_drive_files have RLS enabled, no browser grants. Only service_role can access them. Verify:

```sql
select tablename, rowsecurity from pg_tables where schemaname='public' and tablename in ('laxmi_drive_connection','laxmi_drive_files');
select has_table_privilege('authenticated','public.laxmi_drive_connection','SELECT') as browser_can_read_tokens;
```
Expected two true RLS rows and false for browser_can_read_tokens.

## 3. Google Cloud
Use existing OAuth web client and Drive API. Authorized JavaScript origins include http://localhost:5173. For popup code exchange the redirect URI used by the server is the exact calling origin. Add http://localhost:5173 to Authorized redirect URIs as well (no trailing slash). Keep drive.file scope, External Testing and the same business test account. External testing refresh tokens may expire after 7 days. Do not publish until Google requirements are satisfied. Obtain the existing OAuth client secret from Google Cloud; never place it in frontend or git. If Google does not return a refresh token, revoke the old app grant in your Google account permissions and reconnect using the same account.

## 4. Deploy Edge Function (Windows CMD)
Install/use Supabase CLI via npx; run from the project root. Authenticate privately:

```cmd
npx supabase login
npx supabase link --project-ref xoctaicyvdwptuqydqsz
```
Generate a 32-byte random encryption key locally:

```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```
In Supabase Dashboard > Edge Functions > Secrets set the following values (do not share or commit them):
- GOOGLE_CLIENT_ID: existing OAuth client ID
- GOOGLE_CLIENT_SECRET: existing OAuth client secret
- DRIVE_TOKEN_KEY: generated base64 key; retain securely, do not rotate without migrating stored tokens
- DRIVE_ALLOWED_ORIGINS: http://localhost:5173

SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by hosted Supabase Edge Functions. Never put the service role key into Vite. Deploy:

```cmd
npx supabase functions deploy laxmi-drive --no-verify-jwt
```
The gateway JWT check is disabled to avoid legacy signing-key compatibility issues; the function itself requires a bearer token, validates it with Supabase Auth getUser on EVERY non-preflight request, derives owner from that verified user, checks their workspace, and restricts CORS to configured origins. Do not remove those checks. If deploying through the dashboard, ensure equivalent settings and include the entire index.ts.

## 5. Run frontend
Keep the existing Supabase credentials and VITE_GOOGLE_CLIENT_ID in .env.local; VITE_DATA_MODE=cloud. No Google secret in that file.

```cmd
npm run build
npm run preview
```
Open http://localhost:5173 (not LAN IP or 127.0.0.1). Sign in, go to Backup & Google Drive, connect once. Grant permission for the intended business account. Existing browser-only authorization cannot be migrated; one new consent is required. A saved server authorization is not proof that Google has not revoked it; errors appear during actual uploads. Disconnect/revoke then reconnect if required.

## 6. Live verification
1. Refresh browser and confirm Drive remains connected without a Google popup. Open separate authenticated session and confirm status there too.
2. Create test bill; wait through a polling cycle, verify PDF in Drive. Existing bills may be processed first. Verify manual upload and JSON backup.
3. Disable automatic uploads, create bill, re-enable; verify missed bill catches up. Refresh during upload and retry from two sessions; inspect that only one new file exists per bill ID. Existing duplicates from v0.4.0 are not cleaned automatically.
4. Disconnect and verify status across sessions. Reconnect using same account. Confirm browser cannot read token table; unauthenticated function request must fail. Do not change Google account during active uploads.
5. Verify offline queue remains unchanged; confirmed offline bills should be included after synchronization. Conflict resolution remains manual. Keep pending export safe.
6. Run original 35 tests in demo mode after rebuild; restore cloud mode afterward. `npm audit` and `npm audit --omit=dev` again.

## Limitations / security review
This is a source-checked preview, not a live-tested deployment. No background cron; one backup per UTC day only when the app is open. File IDs are isolated per connection, with appProperties lookup on reconnect. Concurrent disconnect/reconnect during uploads is not fully serialized; finish uploads first. Backups are unencrypted JSON files in the chosen Google Drive account (token encryption is separate). The backend verifies bill ID belongs to the authenticated workspace, but the PDF is rendered in the browser and is not independently verified against financial data. Existing JSONB model and client accounting validation remain unchanged. Uploaded invoices represent the first upload, not subsequent returns/payments. A deleted Drive file is not automatically restored. Review these before production.
