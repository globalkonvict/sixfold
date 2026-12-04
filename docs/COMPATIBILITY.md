# Compatibility

Facts here come from the editors themselves: `product.json` in each installed or privately downloaded copy, and test runs recorded with their date and version. Where the build brief guessed differently, the editor wins and the difference is noted.

## Editors (read 2026-12-04)

| Editor | Version read | VS Code base | `applicationName` (CLI) | `urlProtocol` | `dataFolderName` | Default registry | `workbench.html` location | Source |
|---|---|---|---|---|---|---|---|---|
| VS Code Stable | 1.149.0 (`fd90a6de`) | 1.149.0 | `code` | `vscode` | `.vscode` | Visual Studio Marketplace | `out/vs/code/electron-browser/workbench/` | private copy in `.vscode-test/` |
| Antigravity IDE | 2.8.0 (`ideVersion`), product `version` 1.107.0 | 1.107.0 | `antigravity-ide` | `antigravity-ide` | `.antigravity-ide` | Open VSX (`open-vsx.org/vscode/gallery`) | `out/vs/code/electron-browser/workbench/` | installed in `/Applications`; private copy for tests |
| Cursor | 3.33.23 (`2e11a476`) | 1.147.0 (`vscodeVersion`) | `cursor` | `cursor` | `.cursor` | Cursor's own gallery (`marketplace.cursorapi.com`), an Open VSX mirror | `out/vs/code/electron-sandbox/workbench/` (older path) | downloaded build |
| VSCodium | 1.143.17232 (`c072cf64`) | 1.143 | `codium` | `vscodium` | `.vscode-oss` | Open VSX | `out/vs/code/electron-browser/workbench/` | downloaded build |
| Devin Desktop (formerly Windsurf) | not downloaded | 1.141.2 as of v3.12.32 (2026-11-08 changelog) | unverified | unverified | unverified | unverified (team policy can force a gallery URL) | unverified | docs.devin.ai changelog and admin docs |
| VS Code Insiders | not tested | — | `code-insiders` | `vscode-insiders` | `.vscode-insiders` | Visual Studio Marketplace | same as Stable | brief; not verified |

Differences from the build brief's table:

- **Antigravity IDE's install link** is `antigravity-ide:extension/<publisher>.<name>` (the brief said "`antigravity-ide:` scheme"). The CLI is `antigravity-ide`, not `agy-ide`; no CLI is on `PATH` on the test Mac, but the app ships `bin/antigravity-ide`.
- **VSCodium's scheme** is `vscodium:`, not `codium:`.
- **Cursor** installs from its own gallery, which mirrors Open VSX. The downloaded macOS bundle is named `Grok Build.app`; its `product.json` says Cursor.
- **Windsurf** has been renamed Devin Desktop. Its download page no longer exposes a direct file URL, so it was not tested.
- **Antigravity 2.0**, the standalone desktop app, is not built on VS Code and is out of scope.

All checked editors list `workbench.html` in `product.json` `checksums`, so every one of them shows a "corrupt installation" notice while Layer 3 is applied (see DECISIONS D4).

## Surfaces that cannot be styled

| Surface | Why | What Sixfold does |
|---|---|---|
| macOS application menu bar | Drawn by macOS | Nothing. Documented. |
| Native title bar (`window.titleBarStyle: native`) | Drawn by the OS | Layer 2 presets set `custom`; with `native` the title bar keeps OS styling. |
| Menu bar dropdowns on Windows and Linux | Only drawn by the editor when `window.titleBarStyle` is `custom` | Styled when custom; native otherwise. |
| Context menus with `window.menuStyle: native` | Drawn by the OS | Styled only when the menu style is `custom` (VS Code 1.149 has the setting; presets set it). |
| Editor right-click menu | Lives in a Shadow DOM | Reached by `sixfold.js` (DECISIONS D5). |
| Webviews (Markdown preview, extension pages, some agent panels) | Separate documents | Colors follow Layer 1 through `--vscode-*` variables where the webview uses them; no geometry. |
| Antigravity agent manager window (`workbench-jetski-agent.html`) | Separate window and document | Not patched. Colors only. |

## Test matrix

Each cell is **verified** (tested on that date and version), **degraded** (works with a stated limit), **unsupported** (cannot work; fails with a clear message), or **untested**.

<!-- matrix:start -->
| Editor × OS | Layer 1 theme | Layer 2 preset | Layer 3 skin | Remove / rollback | Notes |
|---|---|---|---|---|---|
| VS Code 1.149.0 × macOS 27 (arm64) | untested | untested | spike only (2026-12-04) | spike only: byte-identical (2026-12-04) | |
| Antigravity IDE 1.107.0 × macOS 27 | untested | untested | untested | untested | |
| VSCodium 1.143 × macOS 27 | untested | untested | untested | untested | |
| Cursor 3.33.23 × macOS 27 | untested | untested | untested | untested | Harness cannot drive it (DECISIONS D13) |
| VS Code × Linux (Docker) | untested | untested | untested | untested | |
| Any editor × Windows | untested | untested | untested | untested | No Windows machine available |
<!-- matrix:end -->
