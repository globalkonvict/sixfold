# Sixfold Themes

Six color themes for VS Code and the editors built on it (VSCodium, Cursor, Antigravity IDE, Windsurf).
Each one is its own world, not a palette swap of the same template.

| Theme | Kind | The idea |
|---|---|---|
| **Soft Serve** | light | Warm paper and pastel fills, with darker "ink" versions of each hue for code. Calm and low fatigue. |
| **Blockprint** | light | A screen-printed poster: ink black, flat yellow, blue, pink and green. |
| **Hardwire** | dark | A corporate-dystopia HUD where hazard yellow is the only loud voice. |
| **Noble Gas** | dark | Neon tubing on true OLED black. One accent at a time. |
| **Afterglow** | dark | A 1980s sunset: pink, cyan and orange on deep violet. |
| **Liquid** | dark | Translucent glass over a slow aurora, in aqua and periwinkle. |

![Sixfold themes, command palette open](https://raw.githubusercontent.com/globalkonvict/sixfold/main/screenshots/overview.png)

## Use a theme

1. Open the Command Palette (<kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>).
2. Run **Preferences: Color Theme**.
3. Pick one of the **Sixfold** themes.

For the matching icons, run **Preferences: Product Icon Theme** and pick **Sixfold Icons**.

## What you get

- **Every color key set.** All 1,019 workbench color keys known to VS Code 1.149, VSCodium, Cursor and Antigravity IDE are
  assigned on purpose. Nothing falls back to Dark+ or Light+ by accident. The build fails if a key is missing.
- **Readable code.** Every piece of text, comments included, has at least 4.5:1 contrast against each background it
  can sit on: the editor, the current line, the selection, diff lines and find matches. Indicators such as the cursor,
  focus rings and gutter marks have at least 3:1. A script checks every theme on every build.
- **Color-blind safe states.** Added, modified, removed, error and warning colors stay distinct under simulated
  protanopia and deuteranopia.
- **20 languages.** TextMate scopes for JavaScript, TypeScript, JSX/TSX, HTML, CSS/SCSS, JSON, Markdown, Python, Go, Rust,
  Java, C/C++, C#, PHP, Ruby, shell, YAML, TOML, SQL and Dockerfile, with semantic highlighting on top.
- **A tuned terminal.** All 16 ANSI colors are picked per theme and checked for contrast.
- **Works everywhere.** This extension is purely declarative, so it also works in the web editor (vscode.dev,
  github.dev) and in remote sessions.

## Want the full makeover?

The themes change colors only. **[Sixfold: Full Makeover](https://marketplace.visualstudio.com/items?itemName=globalkonvict.sixfold)**
goes further: each theme's own fonts, corner radius, spacing, shadows, glow or blur, and motion. It is opt-in, shows
every change before it makes it, and removes itself without a trace.

## Links

- [Source and issues](https://github.com/globalkonvict/sixfold)
- [Compatibility by editor](https://github.com/globalkonvict/sixfold/blob/main/docs/COMPATIBILITY.md)
- [Changelog](https://github.com/globalkonvict/sixfold/blob/main/CHANGELOG.md)

MIT licensed. Palettes are original to Sixfold.
