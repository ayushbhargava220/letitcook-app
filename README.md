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
