# sixfold (installer)

Installs, removes or rolls back [Sixfold](https://github.com/globalkonvict/sixfold): six full-workbench themes for VS Code, Cursor, Windsurf, VSCodium and Antigravity IDE.

```sh
npx sixfold                       # pick editors and a theme, see every change, confirm
npx sixfold --theme hardwire --all --yes
npx sixfold --dry-run             # print everything it would do; change nothing
npx sixfold uninstall             # the editor puts everything back on its next start
npx sixfold rollback              # restore the editor's files and your settings from a terminal
npx sixfold status
```

What `install` does, in order:

1. Finds editors by their CLI (`code`, `code-insiders`, `cursor`, `windsurf`, `codium`, `antigravity-ide`) on your `PATH` and in the usual install folders. Use `--cli <path>` for anything else.
2. Prints the plan before any write: every setting with its current and new value, the editor file it will patch, the backup it will make, and whether this install can take the skin at all. Read-only installs (Snap, AppImage, some system packages) get colors and settings only.
3. Downloads the two VSIX files from the GitHub release that matches this version, and checks them against the release's `SHA256SUMS`. Use `--vsix-dir` for local files.
4. Installs them with the editor's own CLI. It backs up `settings.json` once, to `settings.json.sixfold-backup`.
5. Leaves a hand-off note in `~/.sixfold/`. On its next start the editor applies the makeover itself, with its own snapshot, so the **Sixfold: Remove Full Makeover** command can undo it exactly. On macOS this is also the only way that works: App Management lets an app change its own bundle, but not a terminal.

Fonts are bundled inside the extension and loaded by the skin; nothing is installed system-wide. Nothing here uses `sudo` or asks for admin rights.

`rollback` is for when a bad patch keeps the editor from starting. It restores `workbench.html` from the version-stamped backup and puts back the settings Sixfold wrote, using the state file in `~/.sixfold/`. On macOS the file part needs your terminal to have App Management permission (System Settings › Privacy & Security). The command tells you if it doesn't.

Without Node.js 20+, use the shell installers. They install the extensions only, and the editor's first-run notification does the rest:

```sh
curl -fsSL https://raw.githubusercontent.com/globalkonvict/sixfold/main/packages/installer/install.sh | sh
```
```powershell
irm https://raw.githubusercontent.com/globalkonvict/sixfold/main/packages/installer/install.ps1 | iex
```

MIT licence. See the [troubleshooting guide](https://github.com/globalkonvict/sixfold/blob/main/docs/TROUBLESHOOTING.md).
