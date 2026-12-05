# Compatibility

Facts here come from the editors themselves: `product.json` in each installed or privately downloaded copy, and test runs recorded with their date and version. Where the build brief guessed differently, the editor wins and the difference is noted.

## Editors (read 2026-12-04)

| Editor | Version read | VS Code base | `applicationName` (CLI) | `urlProtocol` | `dataFolderName` | Default registry | `workbench.html` location | Source |
|---|---|---|---|---|---|---|---|---|
| VS Code Stable | 1.149.0 (`fd90a6de`) | 1.149.0 | `code` | `vscode` | `.vscode` | Visual Studio Marketplace | `out/vs/code/electron-browser/workbench/` | private copy in `.vscode-test/` |
| Antigravity IDE | 2.8.0 (`ideVersion`), product `version` 1.107.0 | 1.107.0 | `antigravity-ide` | `antigravity-ide` | `.antigravity-ide` | Open VSX (`open-vsx.org/vscode/gallery`) | `out/vs/code/electron-browser/workbench/` | installed in `/Applications`; private copy for tests |
| Cursor | 3.33.23 (`2e11a476`) | 1.147.0 (`vscodeVersion`) | `cursor` | `cursor` | `.cursor` | Cursor's own gallery (`marketplace.cursorapi.com`), an Open VSX mirror | `out/vs/code/electron-sandbox/workbench/` (older path) | downloaded build |
| VSCodium | 1.143.17232 (`c072cf64`) | 1.143 | `codium` | `vscodium` | `.vscode-oss` | Open VSX | `out/vs/code/electron-browser/workbench/` | downloaded build |
| Devin Desktop (formerly Windsurf) | 3.16.16 (`37875ab7`) | 1.141.2 | `devin-desktop` | `devin` | `.devin` | Windsurf's own gallery (`marketplace.windsurf.com`) | `out/vs/code/electron-browser/workbench/` | downloaded build (`Devin.app`), from Windsurf's update service |
| VS Code Insiders | 1.150.0-insider (`0c612946`) | 1.150.0 | `code-insiders` | `vscode-insiders` | `.vscode-insiders` | Visual Studio Marketplace | `out/vs/code/electron-browser/workbench/` | private copy in `.vscode-test/` (read 2026-12-05) |

Differences from the build brief's table:

- **Antigravity IDE's install link** is `antigravity-ide:extension/<publisher>.<name>` (the brief said "`antigravity-ide:` scheme"). The CLI is `antigravity-ide`, not `agy-ide`; no CLI is on `PATH` on the test Mac, but the app ships `bin/antigravity-ide`.
- **VSCodium's scheme** is `vscodium:`, not `codium:`.
- **Cursor** installs from its own gallery, which mirrors Open VSX. The downloaded macOS bundle is named `Grok Build.app`; its `product.json` says Cursor.
- **Windsurf** has been renamed Devin Desktop, and it is now a separate app: `Devin.app`, CLI `devin-desktop`, settings under `Devin`. The 0.1.0 installers look for `windsurf` and don't find it yet; point them at it with `npx sixfold --cli <path to devin-desktop>`, or install from Devin's Extensions view.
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

Each cell is **verified** (tested on that date and version), **degraded** (works with a stated limit), **unsupported** (cannot work; fails with a clear message), or **untested**. Every verified cell was tested against a private copy of the editor, never an installed editor: in `.vscode-test/` on 2026-12-04 and 2026-12-05, and on GitHub Actions runners (throwaway machines) on 2026-12-05.

<!-- matrix:start -->
| Editor × OS | Layer 1 theme | Layer 2 preset | Layer 3 skin | Remove / rollback | Notes |
|---|---|---|---|---|---|
| VS Code 1.149.0 × macOS 27.0.1 (arm64) | verified | verified | verified | verified: byte-identical | All four round-trip routes. A real update from 1.148.0 (`npm run test:update`). 5,000-line scroll at 60 fps with the skin, same as without it |
| VS Code Insiders 1.150.0 × macOS 27.0.1 | verified | verified | verified | verified: byte-identical | All four routes |
| Antigravity IDE 2.8.0 (base 1.107.0) × macOS 27.0.1 | verified | verified | verified | verified: byte-identical | All four routes. Agent manager window stays colors only. Its CLI crashes on about 2 runs in 5; the installer retries that crash |
| VSCodium 1.143.17232 × macOS 27.0.1 | verified | verified | verified | verified: byte-identical | All four routes |
| Cursor 3.33.23 × macOS 27.0.1 | verified by hand | verified | verified by hand | verified: byte-identical | Routes 2 and 3 pass in the harness. Cursor refuses a debugger, so the harness can't see its window (D13); the owner checked the themes and the makeover by hand (2026-12-05). No Cursor captures. Cursor adds its own keys to `settings.json` on first start; Sixfold leaves them alone |
| VS Code 1.149.0 × Ubuntu 24.04 (arm64 Docker + Xvfb; x64 in CI) | verified | verified | verified | verified: byte-identical | All four routes, here (`sh test/linux/run.sh`) and in CI. `install.sh` without Node installed for real in CI from a locally served release, after refusing a tampered file; shellcheck clean |
| vscode.dev / github.dev | expected, not run live | unsupported | unsupported | n/a | The theme extension has no code and vsce tags it `__web_extension`. The makeover edits files, so it is desktop only and the web registries do not offer it |
| VS Code 1.149.0 × Windows Server 2025 (x64, GitHub Actions `windows-latest`) | verified | verified | verified | verified: byte-identical | All four routes on the zip build and on the User installer (`%LOCALAPPDATA%\Programs`). `install.ps1` for real by both routes: with Node (the editor applied the skin on its next start; `rollback` restored `workbench.html` byte for byte) and without Node (from a locally served release, after refusing a tampered file), run as a file and piped into `iex`. Windows PowerShell 5.1. CI run 47472300000 |
| VSCodium 1.143.17232 × Windows Server 2025 | verified | verified | verified | verified: byte-identical | All four routes (CI) |
| VS Code 1.149.0 System installer (`Program Files`) × Windows Server 2025 | expected | expected | unsupported (verified) | n/a: nothing written | Run in CI as a real standard user (Users group only, no Administrators): the skin is refused with the User Installer advice, the install folder is left unchanged, and `npx sixfold --dry-run` reports the install as read-only (`test/windows/standard-user.cjs`, run 47504834201). Colors and settings still apply |
| Devin Desktop 3.16.16 (base 1.141.2) × macOS 27.0.1 | verified by hand | verified | verified by hand | verified: byte-identical | Route 3 (`npx sixfold` with `--cli`, rollback, uninstall) passes in the harness. Routes 1, 2 and 4 stop at Devin's first-run screen, which the harness doesn't dismiss yet. The owner checked it by hand (2026-12-05) |
| Cursor, Antigravity IDE and Devin Desktop × Windows | untested | untested | untested | untested | Needs a real Windows machine (or their Windows builds in CI) |
<!-- matrix:end -->

### What each cell means

- **Layer 1:** only the theme extension is loaded, and all six themes are switched through `settings.json` in one window (`node scripts/layer1-shots.js`). Captures: `screenshots/layer1-code.jpg`, `layer1-codium.jpg` and `layer1-antigravity-ide.jpg`. Side bar, tabs, editor, terminal ANSI colors, panel and status bar are all themed, with no default colors left. Captures run with the editor's AI features on, so the agent panel shows as users see it, except in Antigravity: its agent panel signs in with the Mac owner's own account and greets them by name, so its captures keep AI features off.
- **Layers 2 and 3, Remove:** `npm run test:roundtrip` (`SIXFOLD_EDITOR` plus `SIXFOLD_EDITOR_CLI` for a fork). Four routes:
  1. Hand-off apply, a live check of the skin (stylesheet, bundled Nunito, menu script), then **Sixfold: Remove Full Makeover**.
  2. Installed VSIX, then uninstall through the editor's CLI, which runs the uninstall hook on a later start (D18).
  3. `npx sixfold install`, then `rollback` and `uninstall`.
  4. An editor update: the original `workbench.html` is put back, as an update does. On the next start the extension offers **Re-apply**, one click restores the skin, and Remove still restores the original.

  Each route checks that the `workbench` folder is byte-identical to the original afterwards, that the settings equal the baseline, and that nothing was written to the real `~/.sixfold`.
- **Performance:** `node scripts/perf-scroll.js` scrolls a 5,000-line TypeScript file for 5 seconds per theme with the full makeover, and once with the editor's default theme, where no skin rule matches. On VS Code 1.149.0 (macOS, arm64), Liquid, Afterglow and Noble Gas (the themes with blur, gradients and glow) and the default all ran at 60 fps: median frame 16.7 ms, 99th percentile 17.7 ms, no frame over 33 ms.

### Notes from testing

- **Cursor** rejects `--remote-debugging-port` in release builds, so the harness launches it without one (`cdp: false`). Routes 2 and 3 only watch files, so they run: the theme and preset are written, the skin goes into `electron-sandbox/workbench.html`, and both uninstall and rollback put the folder back byte-for-byte. Whether the skin *looks* right in Cursor (its agent panels, its older layout) has not been seen. A window capture would need macOS Screen Recording permission for the terminal.

- **Antigravity IDE** shows a modal first-run dialog that swallows Enter until "Get Started" is pressed. The harness presses it, and a real user has done so long before installing Sixfold. Its `antigravity-ide --install-extension` and `--uninstall-extension` fail on about 2 runs in 5 with `extensionManagementService depends on antigravityAnalytics which is NOT registered`. `npx sixfold`, `install.sh` and `install.ps1` retry that error, and only that error, up to five times.
- **Windows** (first CI runs, 2026-12-05) found three things, all fixed:
  - VS Code's Windows builds keep `resources\app` in a folder named after the commit (`<install>\fd90a6deb0\resources\app`). The CLI and the harness look one level down for it.
  - Node's `access()` on Windows sees only the read-only attribute, not folder permissions, so a `Program Files` install looked writable. The injector now tries a real write first and, for `Program Files`, says to use the User installer.
  - npm's `npx.ps1` rebuilds its arguments from the caller's source text and dropped the ones `install.ps1` passed on. `install.ps1` calls `npx.cmd` instead.
  - Windows PowerShell 5.1 turns anything a program writes to stderr into an error. With `$ErrorActionPreference = 'Stop'`, the editor CLI's harmless Node deprecation warning ended `install.ps1` without Node on every machine. It now judges the CLI by its exit code.
  - Piped into `iex` (the README's one-liner), the script runs in the user's own window, where `exit` would have closed it. It returns instead and uses exit codes only when run as a file.
- **A real update** (`npm run test:update`, 2026-12-05): a private VS Code 1.148.0 with the full makeover had its app replaced by 1.149.0, as the macOS updater swaps the whole bundle. On the next start the Re-apply notice appeared, one click restored the skin, and Remove left 1.149.0's `workbench` folder byte-identical to a clean copy.
