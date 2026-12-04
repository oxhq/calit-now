# Calit.now public homepage

This directory serves the marketing homepage on `calit.now`. The deployable artifact is **only `landing/public/`**. It has no build, API calls, database, cookies or remote asset dependencies. The event preview is illustrative; it does not send mail. JavaScript only enables the example controls and appearance preference.

The account and product stay on `app.calit.now` and the documentation stays on `docs.calit.now`. The open-source generator and its embed distribution remain on GitHub Pages, built from `site/` by the existing workflow.

## Preview

From repo root:

```sh
python3 -m http.server 18188 --bind 127.0.0.1 --directory landing/public
```

Open <http://127.0.0.1:18188>. To run the desktop/mobile browser checks, install the repo's existing dependencies with `npm ci` and use a local Chrome installation:

```sh
node landing/check.mjs
# Optional: SCREENSHOT_DIR=/tmp/calit-shots CHROME_BIN=/path/to/chromium node landing/check.mjs
# Regenerate the checked-in 1200×630 social image when the hero/brand changes:
node landing/social.mjs
```

## Deploy an update

The `calit-now` project on Cloudflare Pages uses **Direct Upload**, not a GitHub integration. Publish only `landing/public/` to its production deployment. There is no build or runtime configuration. From a clean, reviewed commit, a Cloudflare-authenticated operator can run:

```sh
npx wrangler pages deploy landing/public --project-name calit-now --branch main
```

Alternatively upload a ZIP of the *contents* of `landing/public/` (with `index.html` at the archive root) in **Create deployment → Production**. Do not include the repository, scripts or environment files. Pages hosts the same production deployment at `calit-now.pages.dev` and `calit.now`.

Only the apex is attached to this Pages project. Leave `app`, `api`, `docs`, existing mail records and the GitHub Pages generator independent. See [Cloudflare's Direct Upload guide](https://developers.cloudflare.com/pages/get-started/direct-upload/) and [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

After deployment verify the homepage, a missing URL (actual HTTP 404), the social preview image, app registration/sign-in, documentation and the button generator. Add Terms and Privacy links only after the legal pages are approved, enabled, and verified on the production app. Linking the app domain is not a production host cutover.
