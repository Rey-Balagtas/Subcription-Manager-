# Subly

[Open Subly](https://subcription-manager-orpin.vercel.app/) · [Run locally](#run-locally) · [Deploy your own copy](#deploy-your-own-copy)

Subly tracks recurring expenses on your phone or desktop. See what renews next, how much your subscriptions cost per month, and which categories take up the most of your budget.

## Start tracking

1. Open [Subly](https://subcription-manager-orpin.vercel.app/) and choose **Continue with Google** or request an email sign-in link. Open the latest link in the same browser profile on the same device that requested it. If you use a private window, keep it open until sign-in finishes.
2. Use **My data** for your subscriptions or choose **Sample data** to explore. Adding a subscription while viewing samples saves it to **My data**. Editing a sample leaves your own list untouched.
3. Select **Add subscription** or pick a service from the starter list. Enter the price, billing cycle, and a past or upcoming billing date. Check the next renewal and monthly estimate before saving.
4. Open **Settings** to choose your currency, set up reminders, or download a backup.

| View | What you can do |
| --- | --- |
| **Overview** | Switch between monthly and yearly estimates. Set a monthly budget against the average cost of active plans. Scheduled charges include today through the next six days or today through month end, including repeated weekly payments. Press `/` to search by service or plan and use the status buttons to see active or paused subscriptions. |
| **Calendar** | Select a day with renewals to see its payments and total. Choose **Show all** for the month. The current month shows payments from today onward. |
| **Insights** | Compare monthly or yearly costs and expand a category to see what each subscription contributes. |

Select a subscription to edit it. The three-dot menu also lets you pause or resume tracking and delete an entry. Pausing or deleting in Subly won’t change your plan with the service provider.

**How totals work.** A ₱1,200 yearly plan adds ₱100 to the monthly estimate. Weekly plans use 52 payments per year. Paused plans contribute nothing. The default currency is Philippine pesos (PHP). Changing the currency relabels existing prices without converting them.

## Renewal reminders

Subly schedules reminders three days before an active subscription renews.

| Option | How it works |
| --- | --- |
| Desktop alerts | Enable notifications in Settings and keep Subly open. Missed alerts can appear when you return through renewal day. |
| Calendar download | Import the `.ics` file into a calendar that supports reminders. It covers the next 365 days. Replace the imported calendar after changing plans. |
| Email digest | When delivery is configured, verified accounts with email reminders enabled receive one email listing all plans due three days later. Check Settings for delivery availability. |

## Your data

Each signed-in account has a private tracker in Supabase. Refresh to see edits from another device. A revision check prevents an older copy from overwriting newer changes.

Use **Settings → Download personal backup** to save your subscriptions, monthly budget and currency as JSON. **Restore personal backup replaces your current list, budget and currency.** Download a fresh backup before restoring. Keep backups and calendar exports private because they contain subscription details.

Moving from the original browser-only version? In the original browser profile, open the local sign-in page and select **Download previous local data**. Sign in and restore that file from Settings.

## Run locally

Subly uses React 19, Vite 8, Supabase Auth, and PostgreSQL. Development and tests have been run on Windows with Node.js 26 and npm 12.

```sh
git clone https://github.com/Rey-Balagtas/Subcription-Manager-.git
cd Subcription-Manager-
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173/). In PowerShell, use `npm.cmd` if script execution is blocked.

- **Browser-only development** works when both Supabase variables are absent. Data stays in that browser profile.
- **Account development** requires a configured Supabase project. Set the two values below in `.env.local`, allow `http://localhost:5173/` in Supabase Auth, and restart Vite.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

## Deploy your own copy

### 1. Prepare Supabase

For a new project, apply the SQL files in [supabase/migrations](supabase/migrations/) in filename order before the first sign-in. The schema uses [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) to isolate account data.

> **Existing deployment** — Apply the new budget migration before deploying the updated dashboard. The initial migration was applied manually through the SQL Editor. Skip that migration on the original project. Reconcile the migration history before enabling automated migrations.

### 2. Deploy to Vercel

Import the repository using the Vite preset. Set both `VITE_` variables from [.env.example](.env.example) in production and deploy. In Supabase Auth → URL Configuration, set the Site URL to your deployed HTTPS URL and use that same origin for sign-in. For any additional origin, allow the callback including its flow ID, for example `https://staging.example.com/?sb_flow_id=*`.

The security headers in `vercel.json` apply to every route. If you use another Supabase project, replace the exact HTTPS origin in `connect-src` with your `VITE_SUPABASE_URL`. If you change the inline theme script in `index.html`, update the script hash in the policy and run `npm test`.

### 3. Configure sign-in

Google and email sign-in use PKCE. Preserve the `sb_flow_id` query parameter through redirects so each link uses its own verifier, even after a failed resend. Keep the email template linked to the Supabase confirmation URL so verification redirects back to Subly with a one-time code. Older links issued before the switch require a fresh sign-in.

For **Google**, create a Web application client in [Google Auth Platform](https://console.cloud.google.com/auth/clients). These two URLs serve different purposes.

| Google OAuth field | Value |
| --- | --- |
| Authorized JavaScript origin | Your app origin, such as `https://your-app.vercel.app` |
| Authorized redirect URI | The callback shown in Supabase Auth → Providers → Google, typically `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback` |

Enable Google in Supabase and save the client ID and secret there. Keep the secret out of Git and Vite variables. If the Google app is in testing, add the intended test users. Reload Subly to see **Continue with Google**.

For **email links**, enable email sign-in in Supabase. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) for delivery beyond the built-in provider's limits. If using Gmail, use `smtp.gmail.com` on port 465, sender name Subly, and the dedicated Gmail address as both sender and username. Use a separate app password for Supabase.

### 4. Enable renewal emails (optional)

Sign-in emails and renewal digests use separate delivery settings. Enable Google 2-Step Verification for the sending account and create a dedicated [Gmail app password](https://myaccount.google.com/apppasswords). Add these server-side variables to Vercel and redeploy.

| Variable | Purpose |
| --- | --- |
| `SUPABASE_SECRET_KEY` | Server access to eligible accounts and delivery records |
| `CRON_SECRET` | Long random value for authenticating scheduled requests |
| `REMINDER_FROM` | Dedicated Gmail address used to send digests |
| `GMAIL_APP_PASSWORD` | Gmail app password for Vercel |

[vercel.json](vercel.json) schedules [the renewal job](api/renewals.js) daily at **9 AM Philippine time (01:00 UTC)**. Changes made after the check miss that day's digest.

To verify delivery, use a test environment with one verified account and an active plan due in three days. Run the job, confirm receipt, and run it again to check that no duplicate arrives. The job reserves each account and renewal date before sending and releases the reservation if SMTP submission fails. After a timeout, check Gmail Sent and the reservation before retrying on the same Philippine calendar day.

## Development checks

| Command | What it checks |
| --- | --- |
| `npm test` | Billing dates, reminders, database behavior, and simulated mail delivery |
| `npm run smoke` | Desktop and mobile layouts, sign-in redirects, and account workflows in Chrome with simulated Supabase responses |
| `npm run build` | Production build in `dist/` |

The browser checks require Chrome. The automated tests use temporary browser profiles and an isolated PostgreSQL instance. They do not send real email.
