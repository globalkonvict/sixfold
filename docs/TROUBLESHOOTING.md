# Troubleshooting

Find your symptom below. Each entry says what is happening, why, and what to do. If nothing here fits, see [Reporting a problem](#reporting-a-problem) at the end.

Two commands help with almost everything:

- **Sixfold: Show Status** (command palette) prints what is applied, to which editor folder, for which editor version, and where the backups are.
- **`npx sixfold status`** (terminal) does the same for every editor it finds, without opening one.

---

## "command 'sixfold.apply' not found"

The makeover extension (`globalkonvict.sixfold`) is installed, but its companion, **Sixfold Themes** (`globalkonvict.sixfold-themes`), is not. The editor won't start the makeover without the companion, so none of its commands exist. The editor normally installs the companion along with the makeover. It can miss it when the registry lookup fails at that moment, as happened on Open VSX in the first minutes after 0.1.0 was published.

Install **Sixfold Themes** from the Extensions view, or from a terminal (`code`, `cursor`, `codium`, `windsurf` or `antigravity-ide`):

```sh
code --install-extension globalkonvict.sixfold-themes
```

Then run **Developer: Reload Window**. `npx sixfold` installs both extensions together and avoids this.

## "Your installation appears to be corrupt"

**What it is.** VS Code and every editor built on it keep a checksum of their own files. Layer 3, the skin, adds a block to one of them, `workbench.html`, so the checksum no longer matches and the editor shows this notice. Nothing is broken. The notice is the editor being honest about a file that was changed on purpose.

**What to do.** You can choose **Don't Show Again** on the notice. If you'd rather not see it at all, use **Sixfold: Use Colors Only**, which removes the skin and keeps the themes and settings. **Sixfold: Remove Full Makeover** removes everything and the notice goes with it.

Sixfold never rewrites the editor's checksums to hide the notice. That would make the editor lie about its own files ([DECISIONS D4](DECISIONS.md)).

## The skin disappeared after an editor update

**Why.** An update replaces the editor's files, `workbench.html` included, so the skin block is gone. Layer 1 (colors) and Layer 2 (settings) live outside the editor's folder, so they stay.

**What to do.** On the first start after the update, Sixfold shows *"An editor update removed the Sixfold makeover. Re-apply it?"* Choose **Re-apply**, then reload the window. If you dismissed the notification, run **Sixfold: Re-apply Full Makeover** from the command palette.

## The editor won't start, or opens with a broken layout

This shouldn't happen. The skin only adds CSS and one small script, and everything is scoped to the six Sixfold themes. If it does happen, put the editor back from a terminal, without opening it:

```sh
npx sixfold rollback                # every editor it finds
npx sixfold rollback --editor code  # one editor (code, code-insiders, cursor, windsurf, codium, antigravity-ide)
npx sixfold rollback --cli /path/to/bin/code
```

`rollback` removes the skin block and the `sixfold/` folder from the editor's install, restores `workbench.html` from its backup, and puts back the settings Sixfold wrote. Then please [report it](#reporting-a-problem).

**Without Node.js**, restore by hand. In the editor's install folder, the workbench lives in `out/vs/code/electron-browser/workbench/`; Cursor uses the older path `out/vs/code/electron-sandbox/workbench/`.

1. Close the editor.
2. Copy `workbench.html.sixfold-<version>.bak` over `workbench.html`. `<version>` is the editor version and commit, for example `1.149.0-fd90a6de`.
3. Delete the `sixfold/` folder next to it.
4. Your settings are untouched by these steps. To restore them as well, copy `settings.json.sixfold-backup` over `settings.json` in your user settings folder. Only the `npx` installer creates that backup.

The install folder is:

| OS | Usual install folder |
|---|---|
| macOS | `/Applications/<Editor>.app/Contents/Resources/app` |
| Windows (user installer) | `%LOCALAPPDATA%\Programs\<Editor>\resources\app`, or a versioned subfolder such as `<Editor>\<commit>\resources\app` |
| Windows (system installer) | `C:\Program Files\<Editor>\resources\app` |
| Linux (.deb/.rpm) | `/usr/share/code/resources/app` (or `/usr/share/<editor>/…`) |
| Linux (.tar.gz) | `<where you unpacked it>/resources/app` |

## "Cannot write to the editor's install folder"

The skin has to write next to `workbench.html`. Sixfold never asks for administrator rights and never uses `sudo`, so when your user can't write there, it applies colors and settings and explains why the skin is missing. The cause depends on how the editor was installed.

**macOS: App Management.** macOS only lets an app change another app's bundle when it has App Management permission (System Settings › Privacy & Security › App Management).

- Applying from the editor: the editor is changing its own bundle. If macOS asks, allow it.
- `npx sixfold` from a terminal: the terminal would need the permission. The installer doesn't ask for it. It leaves a hand-off note in `~/.sixfold/`, and the editor applies the makeover itself on its next start.
- `npx sixfold rollback` from a terminal: this has to write the bundle itself. Either give your terminal App Management, or open the editor and run **Sixfold: Remove Full Makeover**. You can also uninstall and start the editor once.
- Moving the app to `~/Applications` also avoids the prompt.

**Linux: Snap.** Snap packages are mounted read-only by design. The full makeover needs the `.deb`, `.rpm` or `.tar.gz` build. Colors and settings work in the Snap.

**Linux: Flatpak.** Same as Snap: the app folder is read-only. Use another build for the skin.

**Linux: AppImage.** The image is mounted read-only each time it runs. Extract it once with `./Editor.AppImage --appimage-extract` and run the extracted copy, or use the `.tar.gz` build.

**Linux: .deb or .rpm.** These install under `/usr/share/<editor>`, which belongs to root, so the skin can't be applied as your user. You have two options:

- Use the `.tar.gz` build unpacked in your home folder. This is recommended.
- Give your user write access to that one folder yourself, if you're comfortable with that: `sudo chown -R "$USER" /usr/share/code`. Sixfold will never do this for you. A later package update may reset the ownership.

**Windows: system installer.** An editor installed for all users lives in `C:\Program Files`, which needs administrator rights. Use the **User Installer** from the editor's download page instead; it installs into `%LOCALAPPDATA%` and needs no admin rights.

## Menus or the title bar don't match the theme

Some surfaces are drawn by the operating system, not by the editor, and can't be styled by anything:

- The macOS menu bar at the top of the screen.
- A native title bar (`window.titleBarStyle: "native"`).
- Native context menus (`window.menuStyle: "native"`), and on Windows and Linux the menu-bar dropdowns when the title bar is native.

The settings layer sets the title bar and menus to `custom`, the editor's own. If you change them back to `native`, those surfaces keep the operating system's look. See [COMPATIBILITY](COMPATIBILITY.md#surfaces-that-cannot-be-styled).

## A panel in Cursor, Antigravity IDE or another editor looks plain

Panels that exist in only one editor have their own markup: Cursor's chat, the Antigravity agent panel, and the Antigravity agent manager window (a separate window). Sixfold doesn't restyle their shapes yet. They follow the theme's colors wherever the panel uses the editor's color variables. Webviews, such as the Markdown preview and extension pages, are separate documents and get colors only, if any.

## Antigravity 2.0

Antigravity 2.0, the standalone desktop app, is not built on VS Code, so Sixfold can't run in it. **Antigravity IDE**, the VS Code-based editor, is supported; its CLI is `antigravity-ide`.

## The fonts look wrong

- **Only in the editor text, not the UI:** Layer 2 points `editor.fontFamily` at the theme's code face, with system fallbacks. The face itself ships inside the extension and is loaded by the skin. Without the skin (Colors only, a read-only install, or straight after an editor update), the editor falls back to the next font in the list. Re-apply the skin, or install the face on your system yourself.
- **Your own font is gone:** your previous value was saved before Layer 2 wrote its own. Switch to a theme that isn't Sixfold, or run **Sixfold: Remove Full Makeover**, and it comes back.

## Remove didn't put a setting back

Remove restores each setting Sixfold wrote, unless you changed that setting yourself after Sixfold wrote it. In that case your newer value wins, on purpose. If you installed with `npx sixfold`, there is also a one-time copy of your whole settings file from before the first install: `settings.json.sixfold-backup`, next to `settings.json`.

## I uninstalled Sixfold but the skin is still there

VS Code runs an extension's uninstall hook only after the extension is fully removed, which is on the editor's next start, not straight away ([DECISIONS D18](DECISIONS.md)). Quit the editor completely and open it once; the hook restores everything. If it still doesn't, run `npx sixfold rollback`.

## Performance

The effects are optional. Each one can be turned off in Settings:

| Setting | Turns off |
|---|---|
| `sixfold.effects.blur` | Glass and blur in Liquid. Surfaces become opaque. This one matters most on slower GPUs. |
| `sixfold.effects.glow` | Glow in Afterglow and Noble Gas, and the token glow in Afterglow's editor text. |
| `sixfold.effects.motion` | Entrance motion for the palette, menus and notifications. Motion is also off whenever your OS asks for reduced motion. |

## The installer can't find my editor

`npx sixfold` looks for each editor's command-line launcher on your `PATH` and in the usual install folders. Point it at the launcher directly:

```sh
npx sixfold --cli "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code"
npx sixfold --cli "$HOME/apps/VSCode-linux-x64/bin/code"
npx sixfold --cli "%LOCALAPPDATA%\Programs\Microsoft VS Code\bin\code.cmd"
```

`--user-data-dir` and `--extensions-dir` work the same way as the editor's own flags, for portable installs and custom profiles.

## Downloads fail, or the checksum doesn't match

The installer downloads the two extension files from the GitHub release that matches its version, and checks them against that release's `SHA256SUMS`. A mismatch stops the install before anything is written.

- Behind a proxy, set `HTTPS_PROXY` and also `NODE_USE_ENV_PROXY=1` (Node.js 22.21 or 24 and later); Node's built-in `fetch` ignores proxy variables without it.
- With no network, download the two `.vsix` files and `SHA256SUMS` from the release page, check them, and run `npx sixfold --vsix-dir <folder>`.
- Or install from the Extensions view. Installing **Sixfold** brings **Sixfold Themes** with it.

## Antigravity IDE: "… depends on antigravityAnalytics which is NOT registered"

This error comes from Antigravity IDE's own command-line tool. In version 2.8.0 (VS Code base 1.107), `antigravity-ide --install-extension` and `--uninstall-extension` fail on about 2 runs in 5, whatever extension they are given. `npx sixfold`, `install.sh` and `install.ps1` retry this error, and only this error, up to five times. If you run the editor's CLI yourself, run it again, or install from the Extensions view instead.

## Extensions are managed by policy

Some organisations allow only listed extensions, or point the editor at a private gallery. Ask your administrator to allow `globalkonvict.sixfold` and `globalkonvict.sixfold-themes`. The theme extension on its own is a standard color theme with no code.

---

## Reporting a problem

Open an issue at <https://github.com/globalkonvict/sixfold/issues> with:

1. The output of **Sixfold: Show Status**, or `npx sixfold status`.
2. Editor name and version (**Help › About**), OS and version.
3. How you installed: Extensions view, `npx sixfold`, `install.sh` or `install.ps1`.
4. What you expected, and what happened. A screenshot helps for anything visual.

For a security problem, don't open a public issue; see [SECURITY.md](../SECURITY.md).
