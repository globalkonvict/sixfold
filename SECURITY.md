# Security

Sixfold writes into your editor's install folder (Layer 3) and your `settings.json` (Layer 2), and its installer downloads and installs extensions. Security reports are taken seriously.

## Reporting a vulnerability

Please report privately through GitHub: on the repository page, open **Security › Report a vulnerability**. Don't open a public issue for a security problem.

Include what you found, the affected version, and steps to reproduce. You can expect an acknowledgement within a week. Fixes ship as a patch release, and the advisory credits you unless you'd rather not be named.

## Supported versions

Only the latest release gets security fixes.

## What Sixfold does, so you can check it

- **Extensions.** `sixfold-themes` contains no code. `sixfold` runs inside the editor's extension host. It makes no network requests, collects no telemetry, and opens a URL only when you click a link it shows.
- **Files it writes.** `workbench.html` in the editor's install folder: one block between `<!-- sixfold:start -->` and `<!-- sixfold:end -->`, a `sixfold/` folder beside it (CSS; one script that attaches the menu stylesheet to shadow roots and adds Afterglow's token glow; font files), and a backup of the original. It also writes your user `settings.json`, after snapshotting every value it replaces, and a state file in `~/.sixfold/`; `npx sixfold` also makes a one-time `settings.json.sixfold-backup`. It writes nothing else.
- **Privileges.** Nothing uses `sudo` or asks for administrator rights. Read-only installs are left alone, with an explanation.
- **Downloads.** `npx sixfold` and the shell installers fetch the two VSIX files only from the GitHub release matching their version, and check them against that release's `SHA256SUMS` before installing. Releases are built by GitHub Actions from a tagged commit.
- **Checksums.** The editor reports a "corrupt installation" while the skin is applied. Sixfold doesn't suppress or rewrite the editor's integrity checks.

The script added to the workbench is `packages/makeover/src/shadow-loader.js` (served as `sixfold/sixfold.js`), and the code that writes it is `packages/makeover/src/injector.js`. Both are short enough to read in a few minutes.
