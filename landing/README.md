# Calit.now public homepage

The marketing site and canonical legal pages live at `calit.now`. The interactive workshop shows how 60 guests respond to a schedule change. Choosing a response updates the organizer totals in the current page. Resetting the example restores all 60 guests to the starting state. The example never sends email. The deployable artifact contains the static files under `landing/public` and two HTML documents rendered from the reviewed templates in `landing/legal`. Publish the generated directory as a whole. Direct Upload replaces the production site, so uploading only `landing/public` would remove the legal pages.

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

The `calit-now` Cloudflare Pages project uses [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/). A Git push alone does not update the root site. Use Python 3.10+ with `markdown-it-py==4.0.0` and a fresh output directory outside the checkout.

Use a dedicated publication file outside Git with `CALIT_LEGAL_PUBLISHED=true`, `CALIT_LEGAL_OPERATOR`, `CALIT_LEGAL_ADDRESS`, `CALIT_LEGAL_EFFECTIVE_DATE` (YYYY-MM-DD) and `CALIT_LEGAL_CONTACT_EMAIL`. These are the only publication details the build needs. The rendered contact details are public. Keep the file and generated pages out of source control.

```sh
python landing/build.py --config "$LEGAL_CONFIG" --out "$SITE_OUTPUT"
npx wrangler pages deploy "$SITE_OUTPUT" --project-name calit-now --branch main
```

Review the production homepage, mobile navigation, pricing links, missing URLs, legal pages at `/terms` and `/privacy`, and the social image after deployment. The application, API, docs, mail records and GitHub Pages generator run separately.
