# Build prompt: a six-theme full-makeover suite for VS Code and VS Code-based editors

> **For the human.** Fill in section 0, put this file in the root of an empty Git repository, open that repository in your coding agent (Claude Code, Antigravity, Cursor, Codex) and say: **"Read theme-suite-build-prompt.md and start Phase 0."** The agent stops at the end of every phase and waits for your go-ahead. Sections 1 to 12 are addressed to the agent.

**Contents:** 0 Project values · 1 Mission · 2 The three layers · 3 Target editors · 4 The six themes · 5 Design process · 6 Repository layout · 7 Requirements by layer · 8 Install and distribution · 9 Verification · 10 Working rules · 11 Phases and gates · 12 Definition of done

## 0. Project values

| Key | Value |
|---|---|
| `SUITE_NAME` | Leave blank and the agent proposes five names in Phase 0 |
| `PUBLISHER_ID` | Your publisher ID, registered under the same name on the Visual Studio Marketplace and on Open VSX |
| `REPO` | `github.com/globalkonvict/<suite-name>` |
| `LICENSE` | MIT for code. Each bundled font keeps its own licence file |

## 1. Mission

Build and ship an open-source suite of six editor themes. Each theme follows a different design trend and restyles the whole workbench: title bar, menus, command palette, side bars, tabs, editor, terminal, notifications and status bar. Someone switching between two of the themes should feel they have opened a different application.

The suite has to work in VS Code and in editors built on it, and a new user has to be able to install everything, fonts included, in one step.

You are the design director and the extension engineer. Hold the work to the standard of a paid, award-level theme: no surface left at its default by accident, no palette borrowed from an existing theme, no effect that costs legibility.

## 2. The constraint that shapes everything: three layers

The theme API of VS Code can recolor almost everything and reshape almost nothing. Fonts, spacing, corner radius, shadows and the geometry of the command palette and menus are outside it. A full makeover therefore has three layers with very different risk. Build them as separate pieces that stack, and make each layer look finished without the next one.

| Layer | What it changes | How | Cost to the user |
|---|---|---|---|
| **1. Theme** | Every workbench color, syntax and semantic tokens, terminal palette, product icons, file icons | Declarative contributions: `themes`, `productIconThemes`, `iconThemes` | None. Works everywhere, including the web editor |
| **2. Preset** | Font families, ligatures, cursor, title bar and command center, activity bar position, minimap, tree indent | Official settings written through the configuration API | Low. It edits user settings, so it needs consent, a snapshot and a restore |
| **3. Skin** | Radius, spacing, borders, shadows, blur, glow, UI font, command palette and menu geometry, motion | CSS and a minimal script injected into the editor's own workbench files | High. Microsoft does not support it: the editor reports that the installation appears to be corrupt, every editor update wipes the patch, and read-only installs (Snap, AppImage, some system-wide installs) cannot be patched |

Layer 1 alone must already be an excellent theme, because many people will stop there. Layer 3 is an enhancement that the user opts into and can remove without a trace.

**Surfaces every theme must cover.** Title bar and command center; menu bar and its dropdowns; context menus; command palette and every quick pick (input, rows, match highlights, keybinding chips, group separators, progress bar); activity bar; side bar, trees and section headers; tabs, breadcrumbs and sticky scroll; the editor (cursor, selection, current line, find matches, bracket pairs, indent guides, gutter, folding, minimap, scrollbars, inlay hints, ghost text, diff, peek, merge); floating widgets (suggest, hover, parameter hints, find and replace, rename); panel (terminal with all 16 ANSI colors, problems, output, debug console); status bar in each of its states; notifications and dialogs; buttons, inputs, dropdowns, checkboxes and badges; settings editor, extensions view and welcome page; source control decorations; debug toolbar; chat and agent panels.

**Platform limits to respect and document.** The macOS application menu bar is drawn by the operating system and cannot be styled. On Windows and Linux the menu bar can only be styled when `window.titleBarStyle` is `custom`. Context menus may be native or custom depending on platform and settings; check what each target offers (look for a menu style setting) and record the result. Where a surface cannot be reached, say so in the docs. Do not fake it.

## 3. Target editors

| Editor | CLI | Default extension registry | Install link |
|---|---|---|---|
| VS Code (Stable and Insiders) | `code`, `code-insiders` | Visual Studio Marketplace | `vscode:extension/<publisher>.<name>` |
| Antigravity IDE | `agy-ide` | Open VSX | `antigravity-ide:` scheme |
| Cursor | `cursor` | Open VSX-based | `cursor:extension/<publisher>.<name>` |
| Windsurf | `windsurf` | Open VSX | Verify |
| VSCodium | `codium` | Open VSX | Verify |

"Antigravity" means **Antigravity IDE**, the VS Code fork. The separate Antigravity 2.0 desktop app is not built on VS Code and is out of scope.

Treat this table as a hypothesis. In Phase 0, read `product.json` in every editor installed on this machine (`applicationName`, `urlProtocol`, `dataFolderName`, and the VS Code version it is based on) and write the facts to `docs/COMPATIBILITY.md`. Forks trail upstream VS Code, so set `engines.vscode` to the oldest API version among the targets. Where this prompt and the installed editor disagree, the editor is right; note the difference.

## 4. The six themes

Names are working titles; check both registries for collisions. Colors are anchors to tune, not a finished palette. Fonts are starting pairings; bundle a font only after confirming that its licence allows redistribution.

### 4.1 Hardwire: cyberpunk, dark
- **Idea.** A corporate-dystopia HUD. Warning-label graphics, with hazard yellow as the only loud voice.
- **Color anchors.** Base `#0A0A0F`, surface `#12131A`, hazard yellow `#FCEE0A`, cyan `#00F0FF`, alert `#FF2A6D`, muted text `#8A8FA3`.
- **Type.** Chakra Petch for UI, with uppercase tracked micro-labels on section headers. JetBrains Mono for code.
- **Shape and depth.** Zero radius. Chamfered corners (clip-path) on the palette, buttons and badges. 1px hairlines, no shadows.
- **Command palette and menus.** A HUD panel with corner brackets; the selected row is a solid yellow block with black text. Menus carry a hazard stripe on the hovered row. The status bar reads as a segmented telemetry strip.
- **Motion.** 80ms hard cuts. One brief glitch when the palette opens.

### 4.2 Afterglow: synthwave, dark
- **Idea.** A 1980s sunset over a grid. Warm-to-cool gradients, with glow treated as a light source.
- **Color anchors.** Base `#1B1030`, surface `#251A3D`, pink `#FF4FA3`, cyan `#36E4F2`, sunset `#FF9E44`, lemon `#FFE66D`, text `#D6CFF2`.
- **Type.** Outfit for UI. Victor Mono for code, using its cursive italics for keywords and comments.
- **Shape and depth.** 8px radius. Glows in place of shadows. A pink-to-cyan gradient hairline under the active tab and around floating widgets.
- **Command palette and menus.** Dark glass with a gradient border and a soft bloom. Neon text glow on a small set of token types, behind a toggle. A horizon line across the status bar and a faint perspective grid in the empty editor.
- **Motion.** Slow 200–300ms eases. Glow intensifies on focus only.

### 4.3 Soft Serve: soft pastel, light
- **Idea.** Calm, tactile, low fatigue. A light theme that is not white: warm paper with pastel accents.
- **Color anchors.** Paper `#FBF6F0`, raised surface `#FFFFFF`, text `#4A4458`, lavender `#8E7CC3`, peach `#F2A488`, mint `#6FB8A5`, sky `#6FA8DC`. Pastels are for fills; syntax needs a darker "ink" version of each hue to reach contrast.
- **Type.** Nunito for UI. Maple Mono for code.
- **Shape and depth.** 14–16px radius, pill tabs, panels as floating islands with gaps between them. Soft two-layer shadows, no hard borders.
- **Command palette and menus.** A pillow card with a large rounded search field; the selected row is a pastel pill. Menus have tall, generous rows. Status bar items become floating pills.
- **Motion.** 180ms ease-out. No bounce.

### 4.4 Noble Gas: neon, OLED black
- **Idea.** Neon tubing on true black. Light comes from outlines and never from fills, one accent at a time.
- **Color anchors.** Base `#000000`, surface `#07070A`. One accent, switchable in settings: Krypton green `#7CFF4D` (default), Argon violet `#8B5CFF`, Xenon blue `#4DD8FF`, Neon orange `#FF4D2E`. Syntax is near-monochrome grey with tints of the accent.
- **Type.** Sora in light weights for UI. Commit Mono for code.
- **Shape and depth.** 6px radius. Every container is a 1px outline with an outer glow; fills stay black.
- **Command palette and menus.** A black slab with a glowing tube outline. The selected row gets a tube outline and no fill. The focus ring is the brand. Activity bar icons glow only when active.
- **Motion.** A single short flicker when a surface lights up, then steady.

### 4.5 Liquid: glass, dark
- **Idea.** Translucent panes over a slow aurora. Depth comes from blur and light.
- **Color anchors.** Backdrop gradient `#0B1F2A` → `#1C1B3A` → `#3A1B3F`; glass `rgba(255,255,255,0.06)` with a 1px inner highlight; text `#E8EEF5`; aqua `#6EE7D8`; periwinkle `#A5B4FC`.
- **Type.** Instrument Sans for UI. Geist Mono for code.
- **Shape and depth.** 12px radius islands with 8px gaps between side bar, editor and panel. Background blur, soft drop shadows, a specular top edge.
- **Command palette and menus.** A frosted sheet floating over a dimmed, blurred workbench. Menus are frosted too; tabs are glass chips. The surface behind code stays at least 90% opaque, so text never sits on a moving background.
- **Motion.** 220ms fades with a slight scale on open. Ship a "reduce transparency" switch.

### 4.6 Blockprint: neo-brutalist, light
- **Idea.** A screen-printed poster. Thick ink outlines, hard offset shadows, flat blocks of color, no gradients anywhere.
- **Color anchors.** Paper `#FFF8E7`, ink `#111111`, yellow `#FFD60A`, blue `#2B59FF`, pink `#FF5C8A`, green `#00C27A`.
- **Type.** Space Grotesk in bold for UI. Space Mono for code.
- **Shape and depth.** 0–4px radius. 2px ink borders on everything. 4px hard offset shadows with no blur.
- **Command palette and menus.** A bordered box with a hard shadow; the selected row is a solid yellow block. Menus are bordered sheets whose hovered row inverts to ink. Tabs are thick-bordered folder tabs. The status bar is a solid ink bar with yellow badges.
- **Motion.** Instant or 100ms linear. Buttons press down physically: they shift 2px and the shadow shrinks.

**Bench**, in case I ask to swap one: Phosphor (amber CRT terminal), Broadsheet (editorial serif, paper and ink), Kiln (earthy and muted, Japandi).

**The difference test.** Convert six screenshots of the open command palette to greyscale. If the themes cannot be told apart by shape, type and density alone, the makeover is only a palette swap and is not finished.

## 5. Design process: plan with Impeccable before writing theme code

Use the Impeccable skill for all design decisions. If it is missing, install it with `npx impeccable install`, then run `/impeccable` to list the commands your version has. Command names have changed between releases, so use the equivalents if the ones below differ.

1. **`/impeccable init`.** Write `PRODUCT.md`. This is a product surface: a tool people look at for eight hours a day. Its anti-references are the default Dark+ look, generic purple-gradient AI styling and the best-known existing themes.
2. **Build the design lab** (`apps/lab`). A static HTML replica of the workbench showing the open command palette, an open menu, a context menu, tabs, a file tree, an editor with real tokenized code in three languages, the terminal, a notification and the status bar. Mirror the real DOM structure and class names, copied from the editor's developer tools, so the lab's CSS ports to Layer 3 with little change. Add a theme switcher. The lab exists because Impeccable's live mode and detector work on browser pages, and because a change in the lab takes seconds where the real editor needs a restart.
3. **Per theme, `/impeccable shape`.** Answer its interview from the brief in section 4 and ask me only what the brief leaves open. Save the result as `design/<theme>/BRIEF.md`.
4. **Build the theme in the lab** from tokens. Use `colorize`, `typeset` and `layout` where a pass is weak, and `bolder` or `quieter` to calibrate intensity.
5. **`/impeccable critique`, then `/impeccable audit`.** Fix what they find, then finish with `/impeccable polish`.
6. **`/impeccable document`** once the first theme is approved, so that `DESIGN.md` records the shared system the other five build on.

## 6. Repository layout

```text
tokens/<theme>.json     One source of truth per theme: color, type, radius, spacing, shadow, motion
scripts/                Generators and checks (tokens → theme JSON, CSS variables, previews)
packages/themes/        Extension A. Layer 1 only, fully declarative
packages/makeover/      Extension B. Layers 2 and 3, depends on A
packages/installer/     install.sh, install.ps1 and an npx CLI
apps/lab/               Design lab
apps/site/              Landing page with previews and install buttons
fonts/                  Bundled fonts with their licence files
docs/                   COMPATIBILITY, SELECTORS, DECISIONS, TROUBLESHOOTING
screenshots/            Generated, one per theme and surface
```

There are two extensions because their risk differs. A is safe for everyone and runs on the web. B carries all the risk, declares A in `extensionDependencies` so that one install brings both, and sets `extensionKind` to `ui` so that it runs on the local machine during remote sessions. Generate every theme file from tokens; no hand-edited theme JSON.

## 7. Requirements by layer

### 7.1 Layer 1: theme
- Set every color key explicitly. List the keys with **Developer: Generate Color Theme From Current Settings** and fail the build when one is missing.
- Cover TextMate scopes for JavaScript, TypeScript, JSX/TSX, HTML, CSS/SCSS, JSON, Markdown, Python, Go, Rust, Java, C/C++, C#, PHP, Ruby, shell, YAML, TOML, SQL and Dockerfile, and turn on semantic highlighting with `semanticTokenColors`.
- Contrast, enforced by a script over the tokens: all text, comments included, at least 4.5:1; non-text indicators at least 3:1.
- Never rely on hue alone. Added, removed, error and warning states must stay distinguishable with red-green color blindness.
- Product icons: one custom set covering roughly the 60 most visible glyphs (activity bar, tab actions, chevrons, search, source control, debug); the rest fall back to the defaults. A custom file icon set is a stretch goal; otherwise recommend a matching existing one per theme.

### 7.2 Layer 2: preset
- One preset per theme, containing official settings only: editor and terminal font families, ligatures, size and line height, cursor style, `window.titleBarStyle`, `window.commandCenter`, `workbench.activityBar.location`, minimap, tree indent, icon themes.
- Apply a preset when the active color theme becomes one of ours and the user has opted in. Snapshot the user's previous values first, and restore them when the user switches away or disables the makeover.
- Show the list of settings once, before the first write. Edit `settings.json` with a parser that preserves comments.

### 7.3 Layer 3: skin
- **Decide the injection route in Phase 0** and record it in `docs/DECISIONS.md`: write our own injector, or depend on the Custom UI Style extension. Facts to weigh: that extension already handles backup and rollback, but its maintainer describes it as untested on Linux and on forks, it fails on read-only installs, and depending on it puts a second extension and a block of CSS in the user's settings between us and a one-step install. Default to our own injector unless the spike shows it is not viable.
- **Injector behavior.** Locate the workbench files by probing from `vscode.env.appRoot`, since paths differ across versions and forks. Back up the originals with a version stamp before the first write. Patch idempotently between marker comments and verify the result. On activation, detect that an editor update removed the patch and offer to re-apply. On a permission or read-only error, explain the cause and the exact fix; never escalate privileges silently. Provide Apply, Re-apply and Remove commands, and restore the backups from a `vscode:uninstall` hook.
- **Recovery without the editor.** The CLI has a `rollback` command that restores the backups from a terminal, for the case where a bad patch leaves the workbench unusable.
- **The corruption notice.** Decide in Phase 0 whether to update the checksums, as some patchers do, or to leave the notice and explain it. In both cases the consent screen names it.
- **CSS architecture.** `base.css` for shared structure and one file per theme, with all values as custom properties generated from tokens. Use the editor's own `--vscode-*` variables for color so that Layers 1 and 3 cannot disagree. Scope each skin to its color theme, so that switching between our themes switches skins live and any other theme, high contrast included, is left untouched. Find the scoping hook in the developer tools.
- **Selectors are not an API.** Keep them in one place per surface, list each in `docs/SELECTORS.md` with the editor version it was verified on, and make a missing selector fail silently. Put fork-specific panels (Cursor chat, the Antigravity agent panel) in `forks/<name>.css`.
- **Fonts.** There are two routes; spike both in Phase 0 and pick one. (a) `@font-face` rules in the injected CSS that load the bundled files, if the workbench content security policy allows it. This needs no system install. (b) The installer copies fonts into the per-user font folder (`~/Library/Fonts` on macOS; `~/.local/share/fonts` plus `fc-cache` on Linux; `%LOCALAPPDATA%\Microsoft\Windows\Fonts` plus its HKCU registry entry on Windows), which needs no admin rights. Every font stack ends in sensible fallbacks.
- **Effects budget.** Glow, blur and motion are each a setting, and all of them switch off under the reduce-motion preference. Nothing flashes more than once per trigger. Nothing animates on the text editing surface. Scrolling a 5,000-line file must stay smooth with every effect on.
- **Do no harm.** Never hide or move a control, shrink a hit target below 24px or remove a focus indicator.

## 8. Install and distribution

The goal is one step for the user. Build three routes on the same pieces.

1. **Registry install, then one button.** Installing extension B (which brings A) from a registry or an install link is the single click. On first activation B shows one notification: **Apply full makeover**, **Colors only** or **What will change?** The last option opens a page listing every setting and file the makeover will touch. Apply runs Layers 2 and 3 and asks for a restart.
2. **One-line installer** (`curl … | bash`, `irm … | iex`, or `npx <suite>`). It detects installed editors by CLI, lets the user choose, installs the VSIX from the GitHub release, installs the fonts, backs up and merges settings, applies the skin and prints what changed. It supports `--dry-run`, `uninstall` and `rollback`.
3. **Landing page** (`apps/site`) with live previews from the lab and one install button per editor, using each editor's link scheme.

Publish to the Visual Studio Marketplace with `vsce` and to Open VSX with `ovsx`; the forks install from Open VSX. Attach the VSIX files to every GitHub release as well, because Open VSX rate-limits and the installer must not depend on it. Automate all three from a tag in GitHub Actions. Do not publish anything without my explicit go-ahead.

## 9. Verification

- **A private editor copy.** `@vscode/test-electron` downloads its own VS Code build into `.vscode-test/`. Develop and test Layer 3 against that copy, with isolated `--user-data-dir` and `--extensions-dir`. My daily editors are patched only when I say so.
- **Screenshot harness.** Drive that copy with Playwright's Electron support against a fixture workspace: open the command palette, a menu, a context menu, settings, the terminal, a diff and a notification, and capture each theme on each surface into `screenshots/`. Use the images for critique, the README, the site and regression checks after editor updates.
- **Automated checks in CI.** Color key coverage, contrast, token schema, extension packaging, and a patch → verify → rollback round trip that leaves the files byte-identical to the originals.
- **Manual matrix.** Editor × operating system × layer in `docs/COMPATIBILITY.md`, marking each cell verified, degraded or unsupported, with the date and editor version.

## 10. Working rules

- Ask before you write outside the repository (an editor's install folder, my settings, a font folder), before any `sudo`, and before publishing.
- Do not copy code, palettes or icons from existing themes. Study these for approach only, and respect their licences: `bwya77/vscode-dark-islands`, `subframe7536/vscode-custom-ui-style`, `be5invis/vscode-custom-css`, `sukarth/VS-Code-Modernized`, `robb0wen/synthwave-vscode`, `lehni/vscode-fix-checksums`.
- Editor internals change. Before relying on a setting, command, file path or selector named in this prompt, confirm it in the installed editor or the current documentation, and log corrections in `docs/DECISIONS.md`.
- Keep a running list of assumptions and open questions, and raise them at each gate.

## 11. Phases and gates

Stop at the end of each phase, summarize what was built, list open questions and wait for me. One theme goes through every layer before the other five start, because the risk in this project is in Layer 3 and the installer, not in the palettes. Soft Serve goes first because it is the hardest on both contrast and geometry. Liquid goes last because its blur is the biggest performance risk.

| Phase | Work | What you hand me |
|---|---|---|
| **0. Recon and spikes** | Inventory installed editors; fill `COMPATIBILITY.md`; spike the injector on the private copy; spike both font routes; propose five suite names | `DECISIONS.md` with the injection route, the font route and the name shortlist |
| **1. Design system and lab** | Impeccable init; token schema; design lab; Soft Serve designed end to end in the lab | A lab I can open, the brief, and the critique and audit results |
| **2. Layer 1** | Token generator, checks, Soft Serve as a real theme in extension A | A VSIX and screenshots |
| **3. Layers 2 and 3** | Extension B: preset, injector, fonts, first-run flow, remove and rollback, update detection | A VSIX I can test on my own editors, with the round-trip test passing |
| **4. The other five themes** | One at a time, lab → Layer 1 → Layer 3, in this order: Blockprint, Hardwire, Noble Gas, Afterglow, Liquid | Screenshots and the difference test after each |
| **5. Icons** | Product icon set; file icon decision | Before and after captures |
| **6. Distribution** | Installer, landing page, README, troubleshooting guide, release automation | A dry run of every install route |
| **7. Hardening** | Full matrix on every editor I have, accessibility and performance audit, fixes | A release candidate and a 1.0 checklist |

## 12. Definition of done

- Six themes pass the difference test and the contrast checks.
- Layer 1 alone looks complete in every target editor and on the web.
- The full makeover installs in one step by each of the three routes on Windows, macOS and Linux, and Remove returns the editor and settings to their previous state and removes only the fonts it installed.
- After an editor update, the user is offered a one-click re-apply.
- Every unsupported case (read-only installs, native menus, the Antigravity 2.0 app) is documented and fails with a clear message, never with a broken editor.
- `COMPATIBILITY.md` is filled in from real tests, with dates and versions.
