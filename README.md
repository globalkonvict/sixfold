<p align="center"><img src="design/brand/mark.svg" width="96" height="96" alt=""></p>

<h1 align="center">Sixfold</h1>

<p align="center">Six themes for VS Code and the editors built on it, each restyling the whole workbench:<br>type, corners, depth and motion, not only colors.</p>

<p align="center">
  <a href="https://sixfold-site.sarthakwarlock.workers.dev"><strong>Website</strong></a> ·
  <a href="https://github.com/globalkonvict/sixfold/releases/latest">Releases</a> ·
  <a href="https://open-vsx.org/extension/globalkonvict/sixfold">Open VSX</a> ·
  <a href="https://www.npmjs.com/package/sixfold">npm</a> ·
  <a href="docs/TROUBLESHOOTING.md">Troubleshooting</a>
</p>

![The six Sixfold themes in VS Code 1.149](screenshots/overview-workbench.png)

| Theme | Movement | | Interface / code faces | Shape and depth |
|---|---|---|---|---|
| **Soft Serve** | Soft pastel | light | Nunito / Maple Mono | 16 px corners, floating islands, soft shadows |
| **Blockprint** | Neo-brutalist | light | Space Grotesk / Space Mono | Square, 2 px ink outlines, hard offset shadows |
| **Hardwire** | Cyberpunk | dark | Chakra Petch / JetBrains Mono | Square, flat, corner brackets and hazard stripes |
| **Noble Gas** | Neon | dark | Sora / Commit Mono | Thin lit outlines on true black |
| **Afterglow** | Synthwave | dark | Outfit / Victor Mono | Pink and cyan glow, a horizon under the palette |
| **Liquid** | Glass | dark | Instrument Sans / Geist Mono | Frosted glass over a still aurora |

See all six, and try each one live, at **[sixfold-site.sarthakwarlock.workers.dev](https://sixfold-site.sarthakwarlock.workers.dev)**.

Two people using two Sixfold themes should describe two different applications. The [difference test](screenshots/difference-test-workbench.png) shows all six in greyscale: with color gone, the shapes still differ.

## Install

**From the editor (Cursor, VSCodium, Windsurf, Antigravity IDE).** Search for **Sixfold** in the Extensions view. These editors install it from [Open VSX](https://open-vsx.org/extension/globalkonvict/sixfold).

**VS Code** (and Insiders): use one of the commands below. Sixfold isn't on the Visual Studio Marketplace yet, so VS Code's Extensions view doesn't list it. To install by hand instead, download both VSIX files from the [latest release](https://github.com/globalkonvict/sixfold/releases/latest) and install `sixfold-themes` first, then `sixfold` (Extensions view › **…** › **Install from VSIX…**).

Installing **Sixfold** brings **Sixfold Themes** with it. A notification then asks: **Apply full makeover**, **Colors only**, or **What will change?**

**From a terminal**, with Node.js 20 or later. It finds your editors, prints every change, and waits for a yes:

```sh
npx sixfold                    # pick editors and a theme
npx sixfold --theme hardwire --all --yes
npx sixfold --dry-run          # print the plan, change nothing
```

**Without Node.js:**

```sh
curl -fsSL https://raw.githubusercontent.com/globalkonvict/sixfold/main/packages/installer/install.sh | sh
```
```powershell
irm https://raw.githubusercontent.com/globalkonvict/sixfold/main/packages/installer/install.ps1 | iex
```

These hand over to `npx sixfold` when Node.js 20+ is there. Without it, they install the two extensions with the editor's own CLI after checking them against the release's `SHA256SUMS`, and the editor's notification does the rest.

Nothing asks for `sudo` or administrator rights, fonts are bundled inside the extension rather than installed on your system, and the extensions send nothing anywhere.

## What it changes

Each layer works without the ones above it and comes off on its own.

| Layer | Changes | Lives in | Undo |
|---|---|---|---|
| **1. Theme** | Every workbench color key, syntax for 20 languages plus semantic tokens, all 16 terminal colors; the Sixfold Icons product icon set | `sixfold-themes`, a standard color theme extension with no code | Pick another theme |
| **2. Settings** | Editor, terminal and UI fonts; size, line height, ligatures; cursor; title bar and menu style; panel spacing; minimap; tree indent | Your `settings.json`, after a snapshot of every value it replaces | Switch to a non-Sixfold theme, or Remove |
| **3. Skin** | Corner radius, outlines, shadows, glass, glow, entrance motion, and the UI typeface | A marked block in the editor's `workbench.html` plus a `sixfold/` folder beside it; the original is backed up first | Remove restores the original byte for byte |

**Colors only** gives you Layer 1 and touches nothing else. The skin is scoped to the six Sixfold themes: switch to any other theme and the editor looks exactly as before.

Two things to know before applying the skin:

- **The editor will say its installation is corrupt.** That is its checksum of the one file Sixfold patched. Nothing is broken, and Remove clears it. Sixfold never rewrites checksums to hide it.
- **Editor updates remove the skin**, because they replace `workbench.html`. Colors and settings stay. On the next start Sixfold offers a one-click **Re-apply**.

## Undo

| From | Command |
|---|---|
| The editor | **Sixfold: Remove Full Makeover**, or **Sixfold: Use Colors Only** |
| Uninstalling | Uninstall Sixfold, or `npx sixfold uninstall`, then start the editor once; it restores everything on that start |
| A terminal, when the editor won't start | `npx sixfold rollback` |

## Where it works

| | Layers 1 and 2 | Layer 3 skin |
|---|---|---|
| VS Code, VS Code Insiders, VSCodium | Yes | Yes, where your user can write the install folder |
| Cursor, Windsurf (Devin Desktop), Antigravity IDE | Yes | Yes, for the shared VS Code workbench; panels unique to each editor keep colors only |
| Snap, Flatpak, AppImage, root-owned `.deb`/`.rpm`, Windows system installer | Yes | No: read-only install folder. The installer says so and explains alternatives |
| vscode.dev, github.dev | Layer 1 only: the theme extension has no code, so it runs on the web | No: the makeover edits files, so it is desktop only |
| Antigravity 2.0 (standalone app) | No: not built on VS Code | No |

This table is what each editor's architecture allows. What was actually tested, on which version and OS, and when, is in [COMPATIBILITY.md](docs/COMPATIBILITY.md). Surfaces drawn by the operating system, such as the macOS menu bar and native title bars, can't be styled by anything.

## Documentation

- [Troubleshooting](docs/TROUBLESHOOTING.md): the corruption notice, read-only installs, macOS App Management, rollback by hand
- [Compatibility](docs/COMPATIBILITY.md): editors, versions, paths, the test matrix
- [Decisions](docs/DECISIONS.md): why the project works the way it does
- [Selectors](docs/SELECTORS.md): every editor DOM hook the skin uses, with the builds it was verified on
- [Releasing](docs/RELEASING.md) and the [release checklist](docs/RELEASE-CHECKLIST.md): accounts, secrets, the tag-to-registry pipeline, and what 1.0 still needs
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Changelog](CHANGELOG.md)

## Repository

```
tokens/              one JSON file per theme: the single source for colors, type, shape, depth and motion
packages/themes/     Layer 1: the color theme extension (generated themes, Sixfold Icons)
packages/makeover/   Layers 2 and 3: presets, skins, injector, consent page, uninstall hook
packages/installer/  npx sixfold, install.sh, install.ps1
apps/lab/            design lab: captured workbench DOM, skin reloads live from source
apps/site/           landing page for Cloudflare Workers static assets
fonts/               bundled faces, each with its licence (fonts/fonts.json lists sources)
scripts/             build, checks, packaging, screenshots, icons, site
test/                unit tests, the end-to-end round trip, a fixture workspace
design/              per-theme design briefs and the brand mark
docs/                the documentation above
```

## Development

Requires Node.js 20 or later.

```sh
npm install
npm run build          # tokens -> themes, presets, skins, product icons, bundled extension code
npm test               # unit tests plus every static check (coverage, contrast, schema)
npm run lab            # design lab on http://localhost:4747; edit packages/makeover/skins/*.css and reload
npm run package        # both VSIX files into dist/
npm run test:roundtrip # end to end: installs into a private VS Code copy, applies, removes, checks byte-identity
npm run screenshots    # recapture screenshots/ from a private VS Code copy
npm run screenshots:layer1 # the six themes with colors only, one montage per editor
npm run perf           # scroll timing on a 5,000-line file, every heavy theme against the default
npm run test:linux     # build, tests, round trip and install.sh in Ubuntu 24.04 (needs Docker)
npm run site           # build apps/site/public
```

The round trip and screenshots download a private copy of VS Code into `.vscode-test/` and never touch your installed editors or settings. See [CONTRIBUTING.md](CONTRIBUTING.md) for how themes are built and tested.

## Licence

Code and themes: [MIT](LICENSE). Bundled fonts keep their own licences, all SIL Open Font License 1.1 (see each folder in [fonts/](fonts)). The workbench CSS in `apps/lab/vendor` is from VSCodium, MIT.

Sixfold is an independent project, not affiliated with Microsoft or any editor vendor. VS Code is a trademark of Microsoft.
