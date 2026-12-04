# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Plain static HTML/CSS for the design lab (`apps/lab`) and the landing site (`apps/site`), served from Cloudflare Workers static assets. The editor extensions are plain JavaScript against the VS Code extension API with no runtime dependencies; the npx installer is a single bundled Node script.

## Users

Working developers who spend eight hours a day inside VS Code or an editor built on it (Cursor, Antigravity IDE, Windsurf, VSCodium) and want their workbench to feel like a different application, not a recolored copy of the default. They judge a theme over weeks of real work: long sessions, diffs, terminals and command palettes, under office light and at night.

## Product Purpose

Sixfold is an open-source suite of six editor themes. Each one restyles the whole workbench in a different design trend, from colors through type, shape, depth and motion. It installs in one step, fonts included, and can be removed without a trace. Success is that two people using two Sixfold themes would describe two different applications, and that nobody ever has to repair their editor because of it.

## Positioning

Most themes stop at the color API. Sixfold ships in three layers that stack: a declarative color theme that is complete on its own and works everywhere, an opt-in preset of official settings with snapshot and restore, and an opt-in skin that reshapes geometry, type and motion. Each layer is built to look finished without the next one, and the risky layer is reversible by command, by uninstall hook, or from a terminal.

## Operating Context

- Used inside VS Code Stable/Insiders, Cursor, Antigravity IDE, Windsurf and VSCodium on macOS, Windows and Linux, including remote sessions and the web editor (Layer 1 only there).
- Installed from the Visual Studio Marketplace, from Open VSX, from a one-line installer (`curl | bash`, `irm | iex`, `npx sixfold`) or from a landing page with one link per editor.
- Layer 3 patches the editor's own workbench files, which the editor reports as a corrupt installation and every editor update wipes; read-only installs (Snap, AppImage, some system installs) cannot be patched.

## Capabilities and Constraints

- Six themes: Soft Serve (pastel, light), Blockprint (neo-brutalist, light), Hardwire (cyberpunk, dark), Noble Gas (neon on OLED black), Afterglow (synthwave, dark), Liquid (glass, dark).
- Every workbench color key is set explicitly; every theme file is generated from `tokens/<theme>.json`.
- Contrast floor: all text 4.5:1, comments included; non-text indicators 3:1; state colors never rely on hue alone.
- Layer 3 never hides or moves a control, shrinks a hit target below 24px or removes a focus indicator. Glow, blur and motion are each a setting and all switch off under reduce-motion.
- The macOS application menu bar cannot be styled; native menus and title bars are documented, never faked.
- Publisher ID `globalkonvict`; repository `github.com/globalkonvict/sixfold`; MIT licence for code, each bundled font keeps its own licence.

## Brand Commitments

- Name: Sixfold.
- Theme names and their pinned aesthetics come from the build brief (`theme-suite-build-prompt.md`, section 4) and are binding.
- Anti-references: the default Dark+ look, generic purple-gradient AI styling, and the best-known existing themes. No palette, code or icon copied from another theme.

## Evidence on Hand

- No users, testimonials, download counts or press exist yet. None may be invented on the site or in the docs.
- Screenshots come from the harness in `screenshots/`; compatibility claims come only from tests recorded in `docs/COMPATIBILITY.md`.

## Product Principles

1. Layer 1 alone must be an excellent theme; everything above it is opt-in.
2. Never leave a user with a broken editor: every write is backed up, verified and reversible, including from a terminal.
3. A makeover changes shape, type and density, not only hue; the greyscale difference test is the bar.
4. Legibility beats effect: no glow, blur or motion is allowed to cost contrast or editing performance.
5. Say what cannot be done (native menus, read-only installs, forks) instead of faking it.

## Accessibility & Inclusion

WCAG 2.2 AA contrast for all text including comments; 3:1 for indicators; red-green-safe diff and diagnostic states; reduce-motion honoured by every animated effect; hit targets and focus indicators never reduced.
