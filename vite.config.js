import { defineConfig } from "vite";

// Expose only a boolean. Server credentials must never reach the client bundle.
export default defineConfig({
  define: {
    "import.meta.env.MAIL_CONFIGURED": Boolean(
      process.env.CRON_SECRET &&
      process.env.SUPABASE_SECRET_KEY &&
      process.env.GMAIL_APP_PASSWORD &&
      process.env.REMINDER_FROM,
    ),
  },
});
