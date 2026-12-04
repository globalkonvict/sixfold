# Sixfold: Full Makeover

The [Sixfold themes](https://marketplace.visualstudio.com/items?itemName=globalkonvict.sixfold-themes) change colors.
This extension changes the rest of the editor to match each theme: fonts, corner radius, spacing, borders, shadows,
glow or blur, and motion. Installing it installs the themes too.

It is opt-in. Nothing is changed until you say so, every change is listed first, and everything can be undone.

![Soft Serve with the full makeover](https://raw.githubusercontent.com/globalkonvict/sixfold/main/screenshots/soft-serve-workbench.jpg)

## How it works

After you install it, one notification asks what you want:

- **Apply full makeover.** Opens the consent page, then applies everything below and asks you to reload.
- **Colors only.** Changes nothing. The themes stay available in the theme picker. You can apply the makeover later.
- **What will change?** Opens the consent page: every setting with its current and new value, and every file.

The makeover has two layers.

**Layer 2: settings.** Each theme comes with a preset of official settings: editor and terminal fonts, ligatures, size,
line height, cursor, title bar style, command center, minimap and tree indent. Sixfold saves your current values first.
When you switch to a theme that is not Sixfold, or remove the makeover, your values come back. A setting you changed
yourself in the meantime is left as you set it.

**Layer 3: skin.** Shape, depth, motion and the UI font cannot be set through settings. Sixfold adds one stylesheet
and one small script to the editor's own `workbench.html`, between `<!-- sixfold:start -->` and `<!-- sixfold:end -->`
markers, after saving the original. The fonts ship inside this extension and load from the editor's folder. Nothing
is installed on your system.

### Things to know before you apply

- **The editor will say your installation "appears to be corrupt".** That is expected: its files were changed on
  purpose. The notice goes away when you remove the makeover. Sixfold does not hide it or rewrite checksums.
- **Editor updates remove the skin.** Each update replaces `workbench.html`. On the next start Sixfold notices and
  offers a one-click **Re-apply**.
- **Read-only installs cannot be skinned.** Snap, AppImage, some system-wide installs and, on macOS, apps the
  editor cannot write to. Sixfold explains the cause and the fix, applies colors and settings, and never asks for
  administrator rights.
- **Only the skin's own themes are affected.** The skin is scoped to the six Sixfold themes. Switch to any other theme,
  high contrast included, and the editor looks exactly as it did before.

## Commands

| Command | What it does |
|---|---|
| **Sixfold: Apply Full Makeover** | Opens the consent page, then applies settings and skin. |
| **Sixfold: Re-apply Full Makeover** | Writes the skin again, for example after an editor update. |
| **Sixfold: Remove Full Makeover** | Restores the original files byte for byte and puts your settings back. |
| **Sixfold: Use Colors Only** | Removes the makeover and keeps the themes. |
| **Sixfold: What Will Change?** | Shows the consent page without applying anything. |
| **Sixfold: Show Status** | Prints what is applied, where, and for which editor version. |

## Settings

| Setting | Default | Effect |
|---|---|---|
| `sixfold.effects.glow` | `true` | Glows in Afterglow and Noble Gas, and the neon token glow in Afterglow. |
| `sixfold.effects.blur` | `true` | Blur and translucency in Liquid. Off makes every surface opaque. |
| `sixfold.effects.motion` | `true` | Entrance motion for the palette, menus and notifications. |

Motion is also off whenever your operating system asks for reduced motion, or `workbench.reduceMotion` is on.
Nothing animates on the text you are editing.

## Undo

- **Sixfold: Remove Full Makeover** from the Command Palette.
- Uninstalling this extension does the same thing automatically, on the editor's next start.
- If the editor will not start at all: run `npx sixfold rollback` in a terminal.

## Supported editors

VS Code 1.107 or later, and the forks built on it: VSCodium, Cursor, Antigravity IDE and Windsurf. See
[COMPATIBILITY.md](https://github.com/globalkonvict/sixfold/blob/main/docs/COMPATIBILITY.md) for what has been
verified on each, and [TROUBLESHOOTING.md](https://github.com/globalkonvict/sixfold/blob/main/docs/TROUBLESHOOTING.md)
if something goes wrong.

MIT licensed. Bundled fonts are under the SIL Open Font License 1.1; their licence files ship next to them.
