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

## Cloudflare Pages settings (when ready to publish)

Use the existing `oxhq/calit-now` repository. Set the project root to the repository root, framework preset **None**, build command **exit 0**, and build output **landing/public**. There are no bindings or secret variables. The top-level 404 document intentionally prevents unknown routes from masquerading as the homepage.

Test the generated Pages preview before assigning the apex. Attach only `calit.now` through the project's **Custom domains** screen; leave `app`, `api`, `docs`, existing mail records and the GitHub Pages generator independent. If `www` should also resolve, it needs its own approved domain/redirect. Do not point the entire zone, wildcard, or mail traffic at this site. See [Cloudflare's static HTML guide](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) and [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

After deployment verify the homepage, a missing URL (actual HTTP 404), the social preview image, app registration/sign-in, documentation and the button generator. Add Terms and Privacy links only after the legal pages are approved, enabled, and verified on the production app. Linking the app domain is not a production host cutover.
