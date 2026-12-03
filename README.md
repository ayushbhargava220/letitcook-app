# letitcook — landing page

Astro static site. Ships zero JS except two tiny scripts (waitlist form + live timer).

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321
```

## Configure (`.env`)

| Variable | What it is |
|---|---|
| `PUBLIC_WAITLIST_ENDPOINT` | Where signups POST. Defaults to FormSubmit → your Gmail. |
| `PUBLIC_DOWNLOAD_URL` | Link to your signed, notarized `.dmg`. |
| `PUBLIC_PRO_CHECKOUT_URL` | Lemon Squeezy / Paddle / Gumroad checkout link. |

**Waitlist setup (FormSubmit):** submit the form once yourself → confirm the email FormSubmit sends
to your inbox → it then gives you a random alias. Put the alias in `PUBLIC_WAITLIST_ENDPOINT`
instead of your Gmail address, so the address isn't public in your site's JS.

Also set `site` in `astro.config.mjs` to your real domain.

## Payments (₹49 India / $5 everywhere else)

```
Get Pro ─┬─ India (from /api/geo) → Razorpay Payment Page (UPI, cards) ─┐
         └─ everyone else         → Paddle overlay checkout ────────────┤
                                                                         ▼
        /api/razorpay-webhook or /api/paddle-webhook  (signature checked)
                 → Ed25519-signed licence key → emailed via Resend
                 → buyer pastes key in the app (verified offline)
```

### One-time setup

1. **Licence signing keys:** `npm run keys`. Put `LICENSE_PRIVATE_KEY` in Vercel (secret; back it up in
   a password manager). Paste the public key into the Mac app's `App/LicenseManager.swift`.
2. **Resend** (resend.com): create an API key → `RESEND_API_KEY`. Until you verify a domain,
   keep `EMAIL_FROM=letitcook <onboarding@resend.dev>` (it can only email your own address,
   which is fine for testing).
3. **Razorpay (India):**
   - Create a Payment Page "letitcook Pro", fixed amount ₹49, make **Email** a required field.
     Its URL → `PUBLIC_RAZORPAY_PAGE_URL`.
   - Settings › Webhooks › Add: URL `https://<your-site>/api/razorpay-webhook`, event
     `payment.captured`, choose a secret → `RAZORPAY_WEBHOOK_SECRET`.
4. **Paddle (international):**
   - Catalog › Products: "letitcook Pro", one-time price $5 → price ID (`pri_…`) into both
     `PUBLIC_PADDLE_PRICE_ID` and `PADDLE_PRICE_ID`.
   - Developer tools › Authentication: client-side token → `PUBLIC_PADDLE_CLIENT_TOKEN`;
     API key (customers: read) → `PADDLE_API_KEY`.
   - Developer tools › Notifications: destination `https://<your-site>/api/paddle-webhook`, event
     `transaction.completed`; its secret key → `PADDLE_WEBHOOK_SECRET`.
   - Checkout settings: add your site's domain as an approved domain / default payment link.
5. Add every variable from `.env.example` in Vercel › Settings › Environment Variables, then redeploy.

### Test before going live

- `npm test` runs both webhooks offline with fake signed payments (no accounts needed).
- Use **Razorpay test mode** and **Paddle sandbox** (`PADDLE_ENV=sandbox`,
  `PUBLIC_PADDLE_ENV=sandbox`) to make a full fake purchase. Check that the email arrives and that
  the key activates Pro in the app.
- Webhook logs: Vercel › your project › Logs.
- Switch to live keys and `production` only after a full successful test.

If `/api/*` returns 404 after deploying, check Vercel › Settings › Functions shows them; the
`api/` folder deploys as Vercel Functions next to the static Astro site.

## Deploy (free)

- **Vercel:** import the repo → framework "Astro" is auto-detected → add the env vars → deploy.
- **Netlify / Cloudflare Pages:** build command `npm run build`, output directory `dist`.

## Before launch

- Add `public/og.png` (1200×630) and uncomment the `og:image` tag in `src/layouts/Base.astro`.
- Replace the example terminal lines in `src/components/ProductShot.astro` with a real run.
- Add privacy-friendly analytics if you want numbers (Vercel Analytics, Plausible, or Umami).

## Structure

```
src/
  layouts/Base.astro        <head>, SEO, fonts
  pages/index.astro         page composition
  components/               Nav, Hero, ProductShot, Waitlist, Features, Security, Pricing, Footer
  styles/global.css         design tokens + buttons
```
