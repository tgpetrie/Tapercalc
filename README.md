# Tapercalc

[![Open in Bolt](https://bolt.new/static/open-in-bolt.svg)](https://bolt.new/~/tapercalculatorbhabit)

## Compass storage

Compass uses IndexedDB for guest workspaces and for the on-device copy of account profiles. A build with no Supabase configuration can run fully in guest mode, including JSON backup and restore and Print Studio. Guest profiles stay on the device. To move one into an account, export it from Settings, sign in, and restore the backup. Restoring creates copies with new profile IDs.

With Supabase configured, Compass uses email/password accounts, persisted sessions, email confirmation, and password reset. It writes account changes to IndexedDB immediately and uploads the latest saved version of each changed profile after a short delay. Pending writes survive a reload and retry on reconnect, after another edit, or through **Sync now** in Settings. On sign-in or reload, Compass reads the cloud profiles and updates local copies that have no pending edits. Simultaneous edits to the same profile use the last successful upload for that profile. The account sync uses the Supabase Data API and Postgres without a separate server, Realtime connection, or storage bucket.

## Before promotion to Vercel production

1. Use an active Supabase project and apply the migration in [supabase/migrations](supabase/migrations). It creates owner-only policies for account profiles, preserves the legacy route and share tables, and keeps token-based summaries separate from private profile data. For an existing project, inspect its existing sharing RPC and policies before promotion. [Supabase migration guide](https://supabase.com/docs/guides/deployment/database-migrations)
2. In Supabase Auth, enable email/password and set the **Site URL** to the production origin. Add the exact preview and local origins you intend to use to the redirect allowlist, including the trailing slash if you enter the root URL. Configure custom SMTP for public confirmation and reset emails. Supabase's default mail service only sends to project team members, so use an SMTP provider with a free allocation if you need a zero-dollar launch. [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel's **Production** environment. For a project using legacy API keys, set `VITE_SUPABASE_ANON_KEY` in place of the publishable key. Use a browser-safe key. Set the same variables in **Preview** if you want to test cloud accounts there. Trigger a new build after setting them because Vite embeds these values at build time. [Vercel environment variables](https://vercel.com/docs/environment-variables)
4. On the configured preview, confirm signup and password reset email delivery, sign in and save a profile, then verify it in a clean browser. Test guest mode and Print Studio there as well.

For local development, copy [`.env.example`](.env.example) to `.env.local` and fill in the same public values. Restart Vite after changing them.

## Tests

Run `npm test`, `npm run build`, and `npm run test:browser`. To run the browser suite against installed Microsoft Edge, set `COMPASS_BROWSER_CHANNEL=msedge`. The default browser run exercises guest mode with the Supabase variables unset. To run the account and shared-link fixtures, set `COMPASS_TEST_CLOUD=1`, `VITE_SUPABASE_URL=https://compass-fixture.test`, and `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_fixture` before running `npm run test:browser`. Those tests intercept the Auth and Data API requests and use synthetic records.
