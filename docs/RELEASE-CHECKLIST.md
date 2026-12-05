# Release checklist

How to publish is in [RELEASING.md](RELEASING.md). This page lists what has to be true first: for the 0.1.0 release candidate, then for 1.0. A ticked item was checked on the date shown. An unticked item still needs doing, and the note says who can do it.

## 0.1.0 release candidate

### Built and checked (2026-12-04)

- [x] Six themes. Every workbench color key is set or deliberately unset (D14); contrast, color-vision and schema checks pass (`npm test`).
- [x] Difference test: in greyscale, the six themes still look like six different applications (`screenshots/difference-test-workbench.png`).
- [x] Layer 1 alone looks complete in VS Code 1.149, VSCodium 1.143 and Antigravity IDE 2.8.0 (`screenshots/layer1-*.jpg`).
- [x] Full round trip on VS Code 1.149 (macOS, Linux, and Windows in CI), VSCodium 1.143 and Antigravity IDE 2.8.0 (macOS). It covers all three install routes and the one-click re-apply after an editor update. `workbench.html` is byte-identical after Remove, and settings return to the baseline.
- [x] Read-only installs and other unsupported cases fail with a message that names the fix (unit tests; TROUBLESHOOTING).
- [x] The heaviest skins scroll a 5,000-line file at 60 fps, the same as the default theme (`npm run perf`).
- [x] Accessibility:
  - Every focusable control keeps a visible focus style. The only `outline: none` rules are on menu rows, where the selected-row fill is the focus indicator.
  - All motion stops under `prefers-reduced-motion`, and Liquid's blur turns off with the reduce-transparency switch.
  - The site works without JavaScript.
- [x] Both VSIX files package with `SHA256SUMS`. The installer packs to 6 files (`npm pack --dry-run`). The icon font builds byte-for-byte reproducibly.
- [x] Docs: README, TROUBLESHOOTING, COMPATIBILITY, SELECTORS, DECISIONS, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, RELEASING, CHANGELOG.

### Before tagging v0.1.0 (owner)

- [x] Create the GitHub repository and push; CI passes on Linux, macOS and Windows (2026-12-05, run 47470567506), including the full round trip on Windows Server 2025 and a real `install.ps1` install.
- [x] The protected `release` environment (you as required reviewer; deploys only from `v*` tags) and private vulnerability reporting (2026-12-05).
- [x] Tokens in the `release` environment, from [RELEASING.md](RELEASING.md) (2026-12-05): `OVSX_PAT`, `NPM_TOKEN`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; and the repository variable `SITE_URL`. `VSCE_PAT` is optional: without it the release skips the Visual Studio Marketplace (D22).
- [x] `npm view sixfold`: the name is still free (2026-12-05).
- [x] Look over the landing site and `apps/site/DESIGN.md` (approved as is, 2026-12-05). The visual direction was chosen and reviewed without a round of your feedback.
- [x] Cursor 3.33.23: the preset and skin apply, and uninstall and rollback restore the folder byte-for-byte (round-trip routes 2 and 3).
- [x] Cursor by hand (owner, 2026-12-05): open it with the full makeover and look at each theme, including Cursor's agent panels. Run **Sixfold: Remove Full Makeover**. Record the result in COMPATIBILITY. The harness can't see Cursor's window (D13).

**v0.1.0 published 2026-12-05** (run 47491020809): the GitHub release with both VSIX files and `SHA256SUMS`, Open VSX (`globalkonvict.sixfold-themes`, `globalkonvict.sixfold`), npm (`sixfold`, with provenance) and the site (https://sixfold-site.sarthakwarlock.workers.dev). The Visual Studio Marketplace was skipped (D22). The site review and the Cursor hand check were done the same day, after launch.

## 1.0

1.0 means every editor and OS the README names has been tested for real, and the release candidate has been used for a while without anyone losing a working editor.

- [x] **Windows** (CI on Windows Server 2025; Cursor, Antigravity and Devin for Windows are still untested in COMPATIBILITY):
  - [x] `install.ps1` by both routes, for real in CI (2026-12-05): with Node, and without Node from a locally served release, as a file and piped into `iex`.
  - [x] Layer 3 on a per-user VS Code install (`%LOCALAPPDATA%\Programs`): all four routes in CI (2026-12-05).
  - [x] A system-wide install (`Program Files`) fails with the read-only message, as a real standard user, and changes nothing (CI job `standard-user`, 2026-12-05).
- [ ] **Cursor:** the re-apply notice after a real Cursor update (the hand check is done).
- [x] **VS Code Insiders** 1.150.0: `product.json` read and all four routes pass (2026-12-05).
- [x] **Devin Desktop 3.16.16 (formerly Windsurf):** `product.json` read; route 3 passes, and the owner checked it by hand (2026-12-05). Still owed: teach the installers its `devin-desktop` CLI, and dismiss its first-run screen in the harness so routes 1, 2 and 4 run.
- [x] **A real editor update:** VS Code 1.148.0 patched, replaced by 1.149.0, Re-apply notice, one click, byte-identical Remove (`npm run test:update`, 2026-12-05). Still owed: the same after a real Cursor update.
- [ ] **Linux packages:** check that Snap and Flatpak installs fail with the documented message, and that a `.tar.gz` install works.
- [ ] Every `untested` cell in the COMPATIBILITY matrix is now verified, degraded or unsupported, with a date.
- [ ] Open issues: none labelled "editor won't start" or "Remove left changes", and none older than two weeks without a reply.
- [ ] `npm run screenshots` against the newest stable VS Code. Update SELECTORS.md for anything that moved.
- [ ] CHANGELOG: move the release notes under `## [1.0.0] - <date>`, then follow RELEASING.md.
