# Subly

A personal subscription tracker for Philippine peso budgets. React 19, Vite 8, Supabase Auth and Postgres, Vercel Cron, and Gmail SMTP. Tested on Windows with Node 26 and npm 12.

## Run locally

1. Run `npm ci`. Use `npm.cmd` if PowerShell blocks npm scripts.
2. Put the Supabase URL and publishable key in `.env.local` using the two VITE variables in .env.example. Without both values, development can run in the original local-only mode when both are absent. Production requires both.
3. Run `npm run dev`. Open http://localhost:5173/ and request a sign-in link. Allow that exact redirect URL in Supabase Auth.
4. For an existing browser-only list, use **Download previous local data** on the local login page in the original browser profile. Restore the JSON from Settings after signing in. Restore replaces the account list.

## Google sign-in

Create a Web application OAuth client in [Google Auth Platform](https://console.cloud.google.com/auth/clients). Use the production origin without a trailing slash as the JavaScript origin and the callback URL shown by Supabase under Authentication → Providers → Google as the authorized redirect URI. If the Google app is in testing, add the intended accounts as test users.

Enable Google in Supabase and save the client ID and secret there. Keep the secret out of the repository and Vite variables. Set the Supabase Site URL to the production site and allow the production URL ending in `/` and `http://localhost:5173/` as redirects. Reload the sign-in page. It checks the public provider settings and shows Google first when enabled. Email remains available if Google is disabled or the settings request fails.

## Database

The initial SQL in supabase/migrations was applied directly to Rey-Balagtas's Project through SQL Editor. Do not run it again there. For a new Supabase project run all migrations in order before the first login. If adopting Supabase CLI migrations later, reconcile the applied migration with its history before enabling automatic deployments.

Each account owns one private tracker row. A revision check prevents stale updates. Refresh to see changes from another device. Sample data stays out of the database. The scheduled job reads only verified, enabled accounts. See [Supabase row security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Production

- Deploy this folder to Vercel with the Vite preset. Set the production variables in .env.example. Only the two VITE values are public. Keep the Supabase secret key, GMAIL_APP_PASSWORD and a long random CRON_SECRET server-side. Set REMINDER_FROM to the dedicated Gmail address. Enable Google 2-Step Verification and create separate [app passwords](https://myaccount.google.com/apppasswords) for Vercel and Supabase. Store the Vercel password as GMAIL_APP_PASSWORD in sensitive production variables.
- In Supabase Auth, set the production site URL and allow the exact HTTPS production redirect ending in /. Set up [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) for sign-in links to friends. Use smtp.gmail.com on port 465, sender name Subly, the dedicated Gmail address as both sender and username, and the second app password. Never use your regular Google password.
- Redeploy after changing variables. [Vercel Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) calls /api/renewals daily at 01:00 UTC (09:00 Philippine time). Each verified account gets one digest for active subscriptions due three calendar days later. Changes after the daily check miss that day's email.
- A unique account and renewal date reservation prevents concurrent sends. Failed SMTP submissions release their reservations. Failed sends return a non-success status. Review Vercel logs and rerun the job the same Philippine day if necessary. If the function times out during delivery, check Gmail Sent and the reservation before retrying. Email acceptance does not guarantee inbox delivery.
- Before sharing, verify an actual sign-in link, create a test plan due three days ahead, and run the production cron once with only the intended test account due. Verify the message arrives and rerunning does not repeat it.

## Tests

Run `npm test`, `npm run smoke`, and `npm run build`. Tests use an isolated PostgreSQL instance and simulated mail delivery. Browser checks require Chrome and use temporary profiles with a local Vite server and simulated Supabase responses. No production users or email sends are needed.
