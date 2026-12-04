# Decisions

Each entry records what was decided, the evidence it rests on, and what it costs. Dates are when the evidence was gathered. Corrections to the build brief (`theme-suite-build-prompt.md`) are marked **Correction**.

## D1. Suite name: Sixfold (2026-12-04)

Shortlist, checked against npm, Open VSX and the Visual Studio Marketplace on 2026-12-04:

| Name | npm | Open VSX | Marketplace | Note |
|---|---|---|---|---|
| **Sixfold** | free | no match | no match | Chosen. Says "six" and "a fold of fabric", one word, easy to type in `npx sixfold`. |
| Wardrobe | `wardrobe-themes` free | near matches only | free | Good metaphor, but generic in search results. |
| Costume | `costume-themes` free | near matches only | free | Reads as novelty. |
| Hexad | free | unrelated matches | `hexadog-icons` is close | Confusable with hex/binary tools. |
| Masque | **taken** on npm | `marquee` close | a Masquerade-themed extension exists | Rejected. |

IDs: extension A is `globalkonvict.sixfold-themes`, extension B is `globalkonvict.sixfold`, the CLI is the npm package `sixfold`.

## D2. Publisher ID: `globalkonvict` (2026-12-04)

Chosen by the maintainer. It has to be registered on both the Visual Studio Marketplace and Open VSX (as an Open VSX namespace) before the first release. It appears in `packages/*/package.json`, `apps/site` install links and the installer.

## D3. Layer 3 injection route: our own injector (2026-12-04)

Decided: write our own injector (`packages/makeover/src/injector.js`) instead of depending on the Custom UI Style extension.

Evidence from the spike on a private VS Code 1.149.0 copy (`.vscode-test/`):

- One `<link>` inserted before `</head>` of `workbench.html`, between `<!-- sixfold:start -->` and `<!-- sixfold:end -->`, loads our stylesheet. The workbench CSP (`style-src 'self' 'unsafe-inline'`, `font-src 'self'`) allows it because the stylesheet sits in a folder next to `workbench.html`, which is the same origin (`vscode-file://vscode-app`).
- Apply → Remove left the application folder **byte-identical**, compared by hashing every file before and after.
- The same file layout exists in Antigravity IDE 1.107.0 and VSCodium 1.143. Cursor 3.33.23 still uses the older `electron-sandbox` path, which the injector probes too.

Why not Custom UI Style: it adds a second extension and a block of CSS in the user's settings between us and a one-step install, its maintainer describes it as untested on Linux and on forks, and it fails on read-only installs anyway. Our injector is about 150 lines and owns exactly one marker block plus one folder.

What the injector writes, and nothing else:

1. A backup `workbench.html.sixfold-<version>-<commit>.bak` next to the original, written once, before the first write, only from a clean original.
2. The marker block in `workbench.html` (one `<link>` and one `<script>`, see D5).
3. The folder `sixfold/` next to `workbench.html`, holding `sixfold.css`, `sixfold-shadow.css`, `sixfold.js` and the fonts.

Remove restores the backup when one exists for the running version, otherwise strips the marker block (the insertion is exact, so stripping is exact too), deletes `sixfold/` and any stale backups, then verifies.

## D4. The corruption notice: leave it and explain it (2026-12-04)

VS Code checks the files listed under `checksums` in `product.json` (VS Code 1.149 lists 10 files, Antigravity 11, VSCodium 10, Cursor 6). `workbench.html` is one of them in all four. After patching, the editor shows "Your Code installation appears to be corrupt. Please reinstall." (seen in the spike).

Decided: do **not** rewrite the checksums. Rewriting means editing a second file (`product.json`), and it hides a true statement: the installation has been modified. The consent screen names the notice before the first write, and the docs explain the editor's own "Don't Show Again" action. Remove makes the notice disappear on the next start.

## D5. A minimal script is needed, for menus only (2026-12-04)

**Correction** to the assumption that CSS alone reaches every surface. The editor's right-click menu is drawn inside an open Shadow DOM (`.shadow-root-host` with `:host { all: initial }`), so document CSS cannot reach its rows, radius or padding. `--vscode-*` custom properties still inherit through the boundary, so its colors follow Layer 1.

`sixfold.js` is about 20 lines: it watches the workbench for new `.shadow-root-host` elements and adds a `<link>` to `sixfold-shadow.css` inside each shadow root. Inside, rules are scoped with `:host-context(.<theme class>)`. It never touches editor text, makes no network calls and adds no global state. The workbench CSP (`script-src 'self'`) allows it; Trusted Types are not involved because it only creates `<link>` elements.

Every other surface (the explorer's context menu, quick input, notifications, the title bar's custom menus) is ordinary DOM and is styled from `sixfold.css`.

## D6. Skin scoping hook: the theme class on `.monaco-workbench` (2026-12-04)

The workbench root carries the active color theme's id as classes, for example `vs-dark vscode-theme-defaults-themes-2026-dark-json`. Each skin is scoped to its own theme's class, so switching between Sixfold themes switches skins live, and any other theme (High Contrast included) gets no skin rules at all. Verified in the spike with a rule scoped to that class.

## D7. Font route: (a) `@font-face` from the skin folder (2026-12-04)

Both routes were assessed:

- **(a) `@font-face` in the injected CSS.** Spiked on VS Code 1.149: the font loaded (`document.fonts` reports `loaded`), and both the editor and the integrated terminal rendered in it. The workbench CSP's `font-src 'self'` allows files in our `sixfold/` folder. No system install, no admin rights, no registry, no `fc-cache`. Remove deletes the folder, so Sixfold never leaves a font behind and never touches a font the user installed.
- **(b) Copy into the per-user font folder.** Works for every app, but means three platform code paths (a HKCU registry entry on Windows, `fc-cache` on Linux), it can collide with fonts the user already has, and it needs a ledger so Remove deletes only the files Sixfold added.

Decided: **(a)**. Consequence: the bundled fonts exist only while Layer 3 is applied. Layer 2 presets name the bundled family first and end every stack in platform fallbacks, so with Layer 3 off (or on a read-only install) the editor falls back cleanly. If a user already has a family installed system-wide, that copy works with or without Layer 3. The installer's "install fonts" step installs into the same skin folder.

## D8. macOS App Management decides who may patch (2026-12-04)

Finding from the spike: once a signed app bundle has been launched on macOS 13 or later (it gets a `com.apple.macl` attribute), App Management blocks other apps from modifying it. A terminal, and therefore any CLI run from it, gets `EPERM`, even when it runs the editor's own Electron binary as Node. Code running inside the editor (the extension host) **can** patch its own bundle, as long as macOS launched the editor itself (Dock, Finder, `open`).

Consequences:

- On macOS, the extension applies and removes Layer 3 itself. This is the normal path.
- The CLI tries a direct write first. On macOS `EPERM` it hands over: it records the requested action in `~/.sixfold/pending.json`, and extension B performs it on the editor's next start, after the consent the CLI already collected. `sixfold rollback` works the same way, and also prints how to grant the terminal App Management in System Settings for an immediate rollback.
- The test harness launches private macOS copies through LaunchServices (`open -n -a`), so they patch themselves as a real install would.

## D9. `engines.vscode`: `^1.107.0` (2026-12-04)

The oldest VS Code API among installed or downloaded targets is Antigravity IDE 1.107.0. Cursor 3.33.23 is on 1.147.0, VSCodium on 1.143, and Devin Desktop (formerly Windsurf) reported 1.141.2 in its v3.12.32 notes. See `COMPATIBILITY.md`.

## D10. Color key coverage comes from the editors themselves (2026-12-04)

`scripts/sync-color-keys.js` runs **Developer: Generate Color Theme From Current Settings** inside each private editor copy, through a test-only probe extension, and stores the union in `scripts/data/color-keys.json`. On 2026-12-04 that is 1,019 keys: 1,005 from VS Code 1.149.0, 904 from Antigravity IDE 1.107.0 (13 of them Antigravity-only, such as `starkButton.*` and `chatManagement.sashBorder`) and 984 from VSCodium 1.143. The theme generator maps keys by explicit rules with no catch-all, so a key the rules do not name fails the build.

## D11. Lab and site are plain static HTML and CSS (2026-12-04)

Chosen by the maintainer. The lab replays real workbench DOM captured from a private **VSCodium** copy (MIT-licensed binaries, so its compiled workbench CSS and DOM may be redistributed with its notice) and loads the real skin CSS from `packages/makeover`, so a skin edit shows in seconds without restarting an editor. The site is served by Cloudflare Workers static assets.

## D12. Layer 2 settings go through the configuration API (2026-12-04)

Extension B writes presets with `WorkspaceConfiguration.update(..., ConfigurationTarget.Global)`, which edits `settings.json` through the editor's own comment-preserving JSON editor. The CLI, which runs outside the editor, edits `settings.json` with `jsonc-parser`'s `modify`/`applyEdits`, which also preserve comments and formatting.

## D13. Cursor cannot be driven by the harness (2026-12-04)

Cursor 3.33.23 release builds reject `--remote-debugging-port` ("Debugger switches work only in development builds"), and the build did not run a development extension from an isolated profile. Cursor facts in `COMPATIBILITY.md` come from its `product.json`; behaviour has to be checked by hand. The downloaded bundle is named `Grok Build.app`, but its `product.json` identifies Cursor 3.33.23.
