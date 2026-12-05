# Contributing

Thanks for helping. Bug reports, editor-compatibility results and fixes are the most useful contributions; new themes are out of scope (the six are the product).

## Ground rules

- **Original work only.** No code, palettes or icons copied from another theme or extension, even with changes. Product icons are drawn in code (`scripts/icons.js`).
- **Tokens are the source.** Colors, type, shape, depth and motion for each theme live in `tokens/<id>.json`. `npm run build` generates `packages/themes/themes/*.json`, `packages/makeover/presets.json`, `packages/makeover/skins/generated/vars.css` and the icon font. Don't hand-edit generated files; they say so at the top.
- **Never weaken a guarantee.** Every change must keep: Layer 1 complete on its own; the skin scoped to Sixfold themes; Remove restoring files byte for byte; no `sudo`, no admin rights, nothing installed system-wide; and the consent page listing every change before it happens.
- **Your editors stay yours.** Tests and screenshots run against a private copy of VS Code in `.vscode-test/`. Never point a script at your own install or your own settings.

## Set up

```sh
git clone https://github.com/globalkonvict/sixfold && cd sixfold
npm install
npm run build
npm test
```

Node.js 20 or later. macOS, Linux and Windows all work for the build and unit tests; the end-to-end round trip needs a desktop session (or `xvfb-run` on Linux).

## Where things are

| You want to change | Edit | Then run |
|---|---|---|
| A theme color | `tokens/<id>.json` (`color`) | `npm run build && npm test` |
| How a token maps to editor color keys | `scripts/lib/color-map.js` | `npm run build && npm test` |
| A preset setting (fonts, cursor, spacing) | `tokens/<id>.json` (`font`, `shape`, `preset`), `scripts/build.js` (`preset()`) | `npm run build && npm test` |
| Shape, depth or motion | `packages/makeover/skins/<id>.css`, shared rules in `base.css`, `islands.css`, `menu.css` | `npm run lab`, reload |
| How the skin is written into the editor | `packages/makeover/src/injector.js` | `npm test && npm run test:roundtrip` |
| The installer | `packages/installer/src/cli.js`, `install.sh`, `install.ps1` | `npm test`, then a `--dry-run` |
| The landing page | `apps/site/src/` | `npm run site` |

## Checks

`npm test` runs the unit tests and `scripts/check.js`, which fails on:

1. **Coverage:** a color key registered by any target editor (`scripts/data/color-keys.json`) with no rule and no entry in the intentionally-unset list. Refresh the key list from the editors with `npm run sync-color-keys`.
2. **Contrast:** text below 4.5:1 or UI elements below 3:1 against what they actually sit on, composited, including color-vision-deficiency simulations for signal colors.
3. **Schema:** tokens and generated themes against their schemas.

`npm run test:roundtrip` installs both VSIX files into a private VS Code, applies through each route (the extension, the pending hand-off, and `npx sixfold`), removes, and checks that `workbench.html` is byte-identical and settings are back to the baseline. A fourth route puts the original `workbench.html` back, as an editor update does, and checks the one-click re-apply. It opens one editor window at a time and closes it.

To run it against a fork, point it at a private copy of the fork and its CLI:

```sh
SIXFOLD_EDITOR="$PWD/.vscode-test/forks/vscodium/VSCodium.app/Contents/MacOS/VSCodium" \
SIXFOLD_EDITOR_CLI="$PWD/.vscode-test/forks/vscodium/VSCodium.app/Contents/Resources/app/bin/codium" \
npm run test:roundtrip
```

`VSCODE_VERSION=insiders npm run test:roundtrip` runs it on a private VS Code Insiders. `npm run test:update` (macOS) patches a private VS Code 1.148.0, replaces its app with 1.149.0 as an update does, and checks the Re-apply notice and a byte-identical Remove.

`npm run test:linux` runs the build, the tests, the round trip and the `install.sh` dry runs in Ubuntu 24.04 under Docker. `npm run perf` and `npm run screenshots:layer1` produce the numbers and captures quoted in [COMPATIBILITY.md](docs/COMPATIBILITY.md).

## Skins and editor updates

The skin styles the editor's own DOM, which is not an API. Every selector it depends on is listed in [docs/SELECTORS.md](docs/SELECTORS.md) with the builds it was verified on. After an editor release:

1. `npm run screenshots` and compare `screenshots/` with the previous captures (`npm run montage` builds the overview and difference test).
2. Fix what moved, update SELECTORS.md, and note the build you verified on.

A selector that stops matching does nothing; the surface falls back to Layer 1's colors. Keep it that way: no rule may hide or break a surface if its selector misses.

## Pull requests

- One topic per pull request, with a short description of what changed and how you checked it. For visual changes, attach before and after screenshots.
- `npm test` must pass. CI also packages both extensions and runs the round trip on Linux.
- Record a decision that future contributors would otherwise question in [docs/DECISIONS.md](docs/DECISIONS.md), and user-visible changes in [CHANGELOG.md](CHANGELOG.md) under Unreleased.

## Compatibility reports

Tested Sixfold on an editor, version or OS that isn't in [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md)? Open an issue with the editor and version, the OS, the install type (for example `.deb`, Snap or the user installer), the output of **Sixfold: Show Status**, and which of Layer 1, 2 and 3 and Remove worked.

By contributing, you agree that your contribution is licensed under the [MIT licence](LICENSE), and to follow the [code of conduct](CODE_OF_CONDUCT.md).
