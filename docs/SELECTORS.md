# Selectors

Layer 3 styles the editor's own DOM, and those class names are not an API. This page lists every hook the skin relies on, grouped by surface, with the editor builds each was verified on. A selector that stops matching just does nothing: the surface falls back to Layer 1's colors, which are complete on their own. After an editor update, run `npm run screenshots`, compare the captures, and update this page.

**Verified on**

| Key | Build | How |
|---|---|---|
| **VS** | VS Code 1.149.0, macOS arm64, modern UI with floating panels | Live captures from the harness (`screenshots/`), 2026-12-04 |
| **VC** | VSCodium 1.143, classic layout | Lab replica built from DOM captured in a private copy (`apps/lab`), 2026-12-04 |

Theme scoping: every rule sits under `.monaco-workbench.<theme class>`, the class VS Code adds for the active color theme (`globalkonvict-sixfold-themes-themes-<id>-json`). Verified on VS and VC; see D6.

## Workbench shell and parts

| Selector | Used for | VS | VC |
|---|---|---|---|
| `.monaco-workbench` | Scope, UI font, `--vscode-*` overrides | ✓ | ✓ |
| `.monaco-workbench.floating-panels` | Floating-card branch of islands (D17) | ✓ | not present |
| `.monaco-workbench.monaco-enable-motion` | Gate for every entrance animation, together with `prefers-reduced-motion` | ✓ | ✓ |
| `.part.sidebar`, `.part.editor`, `.part.panel`, `.part.auxiliarybar`, `.part.activitybar` | Island radius, edge, depth; Liquid glass | ✓ | ✓ |
| `.part.titlebar`, `.part.statusbar` | Bar backgrounds, Afterglow horizon, Blockprint ink bar | ✓ | ✓ |
| `> .monaco-grid-view` | Liquid: dims and blurs the workbench behind the open palette | ✓ | ✓ |
| `.command-center .command-center-center` | Soft Serve pill command center | ✓ | ✓ |
| `.part > .title > .title-label h2`, `.pane-header .title`, `.composite.title .title-label` | Micro-label case and tracking | ✓ | ✓ |
| `.activitybar .active-item-indicator`, `.activity-bar-badge .badge-content` | Active marker, badges | ✓ | ✓ |

Modern-UI variables, all VS only: `--vscode-cornerRadius-*`, `--vscode-editorArea-cornerRadius`, `--vscode-toolsPanel-cornerRadius`, `--vscode-panels-cornerRadius`, `--vscode-primarySideBar-cornerRadius`, `--vscode-secondarySideBar-cornerRadius`, `--vscode-activityBar-cornerRadius`, `--modern-ui-floating-card-border-color`, `--modern-ui-shell-background` and `--modern-ui-glass-opacity`. Where these are missing, the declarations have no effect.

## Command palette and quick picks

| Selector | Used for | VS | VC |
|---|---|---|---|
| `.quick-input-widget` | Radius, border, shadow, glass, entrance motion; a direct child of `.monaco-workbench` | ✓ | ✓ |
| `.quick-input-widget::after` | Hardwire brackets, Afterglow gradient ring. `::before` is never used: VS Code 1.14x paints its frosted glass with it | ✓ | ✓ |
| `.quick-input-header`, `.quick-input-box .monaco-inputbox` | Search field shape; Afterglow horizon rule | ✓ | ✓ |
| `.quick-input-list .monaco-list-row` (`.focused`) | Row pills, inset and selected-row treatment. Rows are virtualized: their height is never changed | ✓ | ✓ |
| `.monaco-keybinding-key` | Keycap shape | ✓ | ✓ |
| `.quick-input-progress.monaco-progress-container` | Progress bar radius | ✓ | ✓ |
| `:has(> .quick-input-widget:not([style*="display: none"]))` | Liquid: detects that the palette is open | ✓ | ✓ |

## Menus (page and Shadow DOM)

Context menus in the editor and in some views are rendered inside a shadow root (`.shadow-root-host`). `sixfold.js` attaches `sixfold-shadow.css` to each one as it appears, and that file scopes with `:host-context(.monaco-workbench.<theme class>)`. The same `menu.css` and `<id>.menu.css` are used in both places. Native menus (the macOS application menu, and native title bars on any OS) cannot be styled; see TROUBLESHOOTING.

| Selector | Used for | VS | VC |
|---|---|---|---|
| `.shadow-root-host` | Loader hook for shadow menus | ✓ | ✓ |
| `.context-view.monaco-menu-container`, `.monaco-menu-container .monaco-scrollable-element` | Menu surface: radius, border, shadow, glass | ✓ | ✓ |
| `.monaco-menu .action-item.focused .action-menu-item` | Hovered/focused row: Blockprint ink inversion, Hardwire hazard stripe, Noble Gas tube | ✓ | ✓ |
| `.action-menu-item .action-label`, `.keybinding` | Row type and keybinding column | ✓ | ✓ |
| `.action-item .separator` | Separator weight | ✓ | ✓ |

## Tabs and editor chrome

| Selector | Used for | VS | VC |
|---|---|---|---|
| `.tabs-container > .tab` (`.active`) | Pill, folder, chamfer and glass-chip tabs; Afterglow hairline | ✓ | ✓ |
| `.tab-border-top-container`, `.tab-border-bottom-container` | Hidden only where the theme draws its own active marker | ✓ | ✓ |
| `.tabs-and-actions-container`, `.editor-actions` | Tab strip spacing | ✓ | ✓ |
| `.part.editor .editor-group-container.empty` | Afterglow perspective grid in the empty editor | ✓ | ✓ |

## Floating widgets and dialogs

| Selector | Used for | VS | VC |
|---|---|---|---|
| `.editor-widget.suggest-widget`, `.monaco-editor .parameter-hints-widget`, `.monaco-editor .rename-box`, `.monaco-editor .find-widget` | Radius, shadow | ✓ | ✓ |
| `.monaco-hover.workbench-hover`, `.monaco-editor .monaco-hover` | Radius, shadow, glass | ✓ | ✓ |
| `.notification-toast`, `.notifications-toasts .notification-toast-container`, `.notifications-center`, `.notification-list-item` | Radius, border, entrance motion | ✓ | ✓ |
| `.monaco-dialog-box` | Radius, border, entrance motion | ✓ | ✓ |
| `.debug-toolbar`, `.monaco-select-box-dropdown-container` | Radius, shadow | ✓ | ✓ |

## Controls

| Selector | Used for | VS | VC |
|---|---|---|---|
| `.monaco-button`, `.monaco-text-button`, `.extension-action` | Shape; Blockprint press (`:active` shifts 2px) | ✓ | ✓ |
| `.monaco-inputbox`, `.monaco-select-box`, `.suggest-input-container`, `.settings-editor .search-container .monaco-inputbox` | Field shape | ✓ | ✓ |
| `.monaco-count-badge`, `.badge-content` | Badge shape | ✓ | ✓ |
| `.monaco-custom-toggle.monaco-checkbox` | Checkbox radius | ✓ | ✓ |
| `.monaco-scrollable-element > .scrollbar > .slider` | Scroll-thumb radius, never its size | ✓ | ✓ |
| `.statusbar-item`, `.statusbar-item-label`, `.has-background-color`, `.remote-kind` | Status pills and segments. The label is the clickable anchor, so its height is never reduced | ✓ | ✓ |
| `:focus-visible` | Focus color is never weaker than the editor's own | ✓ | ✓ |

## Editor text (Afterglow token glow only)

Only while `sixfold.effects.glow` is on (the default). `sixfold.js` reads `--sf-glow-tokens`, then finds the editor's generated `.monaco-editor .mtkN` rules whose `color` matches one of those colors, and adds a `text-shadow` to them in `<style id="sixfold-glow">`. Nothing changes the geometry of the text surface. Verified on VS.

## Forks

`forks/<name>.css` is for panels that exist only in one fork, such as Cursor's chat or the Antigravity agent panel. It is empty for now. Cursor cannot be driven by the harness (D13), and the Antigravity agent panel hasn't been captured yet, so no selectors there are verified. Fork panels keep Layer 1's colors.
