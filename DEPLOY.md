# Deploying to Cloudflare (Pages + D1)

This folder is a complete Cloudflare Pages project: the site, the API, and the
database schema. No server to run, nothing to keep alive yourself.

## One-time setup

1. **Install Wrangler** (Cloudflare's CLI) and log in:
   ```bash
   npm install -g wrangler
   wrangler login
   ```

2. **Create the D1 database:**
   ```bash
   wrangler d1 create cornerstone-leads
   ```
   This prints a `database_id`. Copy it into `wrangler.toml`, replacing
   `REPLACE_WITH_YOUR_DATABASE_ID`.

3. **Create the `leads` table** in that database:
   ```bash
   wrangler d1 execute cornerstone-leads --remote --file=./schema.sql
   ```

4. **Set the admin key** (protects the `GET /api/leads` endpoint that lists
   submissions — pick any long random string):
   ```bash
   wrangler pages secret put ADMIN_KEY
   ```
   You'll be prompted to paste the value. Save it somewhere safe — you'll need
   it to view your leads later.

## Deploy

```bash
wrangler pages deploy .
```

The first run will ask you to create/connect a Pages project — accept the
defaults or name it `cornerstone-assurance`. Wrangler prints a live URL like
`https://cornerstone-assurance.pages.dev` when it's done. That's your site,
fully live, form and all.

## Verify it works

1. Open the `.pages.dev` URL, fill out the quote form, submit.
2. Check that it saved:
   ```bash
   curl -H "x-admin-key: YOUR_ADMIN_KEY" https://cornerstone-assurance.pages.dev/api/leads
   ```
   You should see your test submission as JSON.

## Redeploying after changes

Every time you edit `index.html` or `functions/api/leads.js`, just run:
```bash
wrangler pages deploy .
```
There's no build step — it's static HTML plus a couple of Functions files.

## Connecting a real domain

In the Cloudflare dashboard: **Pages → your project → Custom domains → Add a
domain.** If the domain's DNS is already on Cloudflare, this takes about a
minute and issues a free SSL certificate automatically.

## What's still on you before this handles real customers

- **TCPA consent language** on the form before agents call/text leads — this
  is a legal requirement for insurance lead gen in the US, not just a nice-to-have.
- **Real logo, phone number, email, and address** — the current ones are placeholders.
- **A privacy policy page** — the footer links to `/privacy-policy`, which
  doesn't exist yet.
- Consider **rate-limiting** the `/api/leads` POST endpoint (Cloudflare's
  dashboard has a free rate-limiting rule you can add) so the form can't be
  spammed by bots.

## Costs

At the traffic level a small agency site sees, this runs entirely on
Cloudflare's free tier: Pages hosting, Pages Functions requests, and D1
storage/reads/writes are all well within the free monthly allowances. You'd
only start paying if the site got substantial (paid-tier) traffic.
