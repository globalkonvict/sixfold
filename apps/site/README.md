# Sixfold site

The landing page, served by Cloudflare Workers as static assets (no Worker script).

```sh
npm run site                                   # builds apps/site/public from src/ (run from the repo root)
python3 -m http.server -d apps/site/public     # quick local look (no _headers, no 404 page)
npx wrangler@4 dev --cwd apps/site             # local preview the way Cloudflare serves it
npx wrangler@4 deploy --cwd apps/site          # deploy (needs a Cloudflare login or CLOUDFLARE_API_TOKEN)
```

`scripts/site.js` copies `src/`, fills each theme's Type, Shape and Motion lines from `tokens/<id>.json` (so the page can't drift from the themes), copies the installer scripts to `/install.sh` and `/install.ps1`, and builds the live replica under `/lab/`: the palette snapshots from `apps/lab`, the VSCodium workbench CSS they need, and the skin assembled from `packages/makeover/skins`. `public/` is generated and ignored by git.

The theme picker and Monochrome switch are CSS only (`:has()`); `site.js` adds copy buttons and the on-request replica.

## Where the images come from

| File | Source |
|---|---|
| `src/img/<theme>-workbench.webp` | `screenshots/<theme>-workbench.jpg`, captured by `npm run screenshots` from VS Code 1.149.0 running each theme with all three layers; converted with `cwebp -q 82` |
| `src/img/<theme>-palette.webp` | `screenshots/<theme>-palette.jpg`, same harness; `cwebp -q 80` |
| `src/img/og.png` | `screenshots/overview-workbench.png` (made by `npm run montage`), scaled to 630 px high and centre-cropped to 1200×630 with `sips` |
| `src/favicon.svg` | `design/brand/mark.svg` |
| `src/fonts/archivo-*.woff2` | Archivo by Omnibus-Type, from Google Fonts, SIL Open Font License (`Archivo-OFL.txt`) |

After recapturing screenshots, regenerate the WebP files:

```sh
for t in soft-serve blockprint hardwire noble-gas afterglow liquid; do
  cwebp -q 82 -m 6 screenshots/$t-workbench.jpg -o apps/site/src/img/$t-workbench.webp
  cwebp -q 80 -m 6 screenshots/$t-palette.jpg  -o apps/site/src/img/$t-palette.webp
done
```
