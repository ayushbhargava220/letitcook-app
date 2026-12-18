# letitcook — website

Landing page for [letitcook](https://github.com/ayushbhargava220/letitcook-app), the free and open-source Mac app
that keeps your Mac awake with the lid closed while AI coding agents work.

Built with [Astro](https://astro.build) as a static site. Deploys to Vercel with no server code.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
```

## Settings

| Variable | What it does |
|---|---|
| `PUBLIC_WAITLIST_ENDPOINT` | Where "Get updates" sign-ups are sent (FormSubmit). |
| `PUBLIC_DOWNLOAD_URL` | Optional. The Download button defaults to `github.com/ayushbhargava220/letitcook-app/releases/latest/download/LetItCook.zip`. |

## Install options shown on the page

- **Download:** the latest `LetItCook.zip` from GitHub Releases.
- **Homebrew:** `brew install --cask ayushbhargava220/tap/letitcook` (from the `homebrew-tap` repo).

## Page sections

Hero (download + Homebrew) · How it works · Features · Compare (vs caffeinate / Amphetamine) · Security ·
Open source · FAQ · Footer. Legal pages: `/privacy`, `/terms`.
