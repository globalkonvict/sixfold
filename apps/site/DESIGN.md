---
name: Sixfold
description: A gallery of six period rooms; the editor rebuilt in six design movements, lit like exhibits on a charcoal wall.
colors:
  room-soft-serve: "#f2a488"
  room-blockprint: "#2b59ff"
  room-hardwire: "#fcee0a"
  room-noble-gas: "#7cff4d"
  room-afterglow: "#ff4fa3"
  room-liquid: "#6ee7d8"
  room-monochrome: "#a39cad"
  darkroom-amber: "#f2b36b"
  wall: "#15131c"
  wall-raised: "#1c1a25"
  wall-recess: "#262331"
  wall-ceiling-light: "#211e2c"
  line: "#34303f"
  well: "#0f0e14"
  terminal-well: "#0d0c11"
  stage: "#08070b"
  ink: "#eeeaf3"
  ink-muted: "#b7afc3"
  ink-faint: "#908899"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 1.2rem + 3.4vw, 4.75rem)"
    fontWeight: 760
    lineHeight: 0.98
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 1rem + 2.2vw, 3rem)"
    fontWeight: 730
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title-label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 650
    letterSpacing: "-0.01em"
  lede:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
  numeral:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 250
    lineHeight: 1
    fontFeature: "tnum"
  code:
    fontFamily: "ui-monospace, SF Mono, Cascadia Mono, Menlo, Consolas, DejaVu Sans Mono, monospace"
    fontSize: "0.875rem"
  code-block:
    fontFamily: "ui-monospace, SF Mono, Cascadia Mono, Menlo, Consolas, DejaVu Sans Mono, monospace"
    fontSize: "0.8125rem"
    lineHeight: 1.65
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  pill: "999px"
spacing:
  gutter: "clamp(20px, 4vw, 56px)"
  section-y: "clamp(56px, 9vh, 104px)"
  hall-gap: "clamp(40px, 5vw, 80px)"
  stack: "22px"
  control-gap: "12px"
  rule-row: "18px"
  max-width: "1360px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.wall}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 26px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "#ffffff"
  button-secondary:
    backgroundColor: "{colors.wall-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.wall-recess}"
  command:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.md}"
    padding: "4px 4px 4px 16px"
    height: "48px"
  copy-button:
    backgroundColor: "{colors.wall-raised}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "38px"
  switch-track:
    backgroundColor: "{colors.wall-recess}"
    rounded: "{rounded.pill}"
    width: "36px"
    height: "22px"
  switch-track-on:
    backgroundColor: "{colors.ink}"
  room-tab:
    textColor: "{colors.ink-faint}"
    typography: "{typography.label}"
    height: "44px"
  room-tab-selected:
    textColor: "{colors.ink}"
  exhibit-frame:
    backgroundColor: "{colors.stage}"
    rounded: "{rounded.lg}"
  caution:
    backgroundColor: "{colors.wall-raised}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.md}"
    padding: "16px 18px"
  terminal:
    backgroundColor: "{colors.terminal-well}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.code-block}"
    rounded: "{rounded.lg}"
    padding: "24px 26px"
---

# Design System: Sixfold

## Overview

**Creative North Star: "The Gallery of Period Rooms"**

The page is a museum wing. The same room, the editor's workbench, is rebuilt in six design movements and hung as exhibits on a charcoal gallery wall. The wall is neutral and quiet; each exhibit is lit from above by a soft spotlight in its own room color, and a museum wall label beside it names the movement and its Materials (Type, Shape, Depth, Motion). The brand mark, a hexagon of six triangles, is drawn as the floor plan: six rooms around an atrium, every room always present, the chosen one struck forward.

Color belongs to the rooms, never to the wall. The page's own chrome is ink on charcoal: one family (Archivo) set heavy and tight for titles and plain for reading, and the platform monospace only where the content is literally a command or code. Density is calm and editorial: long measures held to 34 to 62ch, horizontal hairline rules instead of cards, generous section breathing room.

The page never imitates a room. Blockprint's hard offset shadows, Hardwire's uppercase HUD labels and Afterglow's glow live inside the captures, where they are evidence; the wall stays in its own register so that the six rooms read as six different things.

**Key Characteristics:**
- Charcoal gallery wall (#15131c family) with a faint ceiling light at the top right.
- Six room colors, taken from the brand mark's triangles, used only as light: spotlight, frame edge, underline, focus ring, selection.
- Real editor captures in dark stage frames, rising from dark when chosen.
- Museum wall labels with a Materials list on hairline rules.
- Works without JavaScript: room picker and Monochrome are pure CSS (`:has()`).

## Colors

A neutral violet-charcoal wall and ink, with six saturated room colors that only ever appear as light.

### Primary
The Room Set. Six colors, one per theme, exactly the six triangles of the brand mark. Exactly one is active at a time and flows through the page as `--room`.
- **Soft Serve Peach** (room-soft-serve): the default room; also the initial value of the room color.
- **Blockprint Ink Blue** (room-blockprint).
- **Hardwire Hazard Yellow** (room-hardwire).
- **Noble Gas Neon Green** (room-noble-gas).
- **Afterglow Sunset Pink** (room-afterglow).
- **Liquid Glass Cyan** (room-liquid).
- **Monochrome Gallery Grey** (room-monochrome): replaces the active room color when the Monochrome switch is on; captures, the floor plan and the brand mark all go greyscale with it.

### Secondary
- **Darkroom Amber** (darkroom-amber): the "new value" highlight inside the dry-run terminal, and nowhere else. It is the only non-room hue on the page and is confined to code output.

### Neutral
- **Gallery Wall** (wall): the page background, browser theme color and the plan's hexagon backing.
- **Raised Wall** (wall-raised): secondary buttons, copy buttons, the caution note.
- **Recessed Wall** (wall-recess): button hover, inline code chips, switch track, scrollbar thumb.
- **Ceiling Light** (wall-ceiling-light): the single soft radial at the top of the page (90% by 60% ellipse at 72% / -8%), fading into the wall.
- **Hairline** (line): every rule and border: table rows, label rows, list dividers, button and command outlines, footer top.
- **Well** (well) and **Terminal Well** (terminal-well): the darker insets that hold commands and the terminal sample.
- **Stage** (stage): the near-black behind each capture inside the exhibit frame.
- **Ink** (ink): titles, primary text, primary button fill.
- **Muted Ink** (ink-muted): body paragraphs, ledes, nav, secondary text.
- **Faint Ink** (ink-faint): metadata (movement line, `dt`, table heads, footnotes), unselected room names, link underline color. Passes AA on the wall.

### Named Rules
**The Color Belongs to the Rooms Rule.** No room color is ever a fill on page chrome. It appears only as light: the spotlight halo, the 1px frame edge (30% mix), the selected room's 2px underline, the focus ring, the text selection (42% mix), the replica's uplight, and the copy button's confirmed border. The primary button is ink, not a room color.

**The One Room at a Time Rule.** Exactly one room color is live. Switching rooms crossfades `--room` (registered with `@property` as `<color>`) over 0.9s; nothing on the page carries two room colors at once except the floor plan and the brand mark, which are the full set by definition.

**The Monochrome Test Rule.** Every room-colored element must also read under Monochrome: the switch greys the room color, the captures, the floor plan and the brand mark together, so the remaining difference between rooms is shape alone.

## Typography

**Display Font:** Archivo (with system-ui, sans-serif)
**Body Font:** Archivo (with system-ui, sans-serif)
**Label/Mono Font:** the platform monospace stack (ui-monospace, SF Mono, Cascadia Mono, Menlo, Consolas, DejaVu Sans Mono)

**Character:** One grotesque family doing all the speaking: heavy, tightly tracked titles like gallery vinyl lettering, plain readable body text. The served Archivo files carry a weight axis (100 to 900) but no width axis, so emphasis comes from weight and tracking, never from width.

### Hierarchy
- **Display** (760, fluid 2.6 to 4.75rem, 0.98): the one page headline in the hall.
- **Headline** (730, fluid 1.9 to 3rem, 1.05): section titles.
- **Title / Label** (700, 1.625rem): the room name on a wall label.
- **Title** (650, 1.1875rem): row and route titles; table row headers at 1.125rem.
- **Lede** (400, 1.1875rem, 1.55): the hall lede, max 34ch; section ledes at 1.125rem, max 62ch.
- **Body** (400, 1.0625rem, 1.6): running text, held to 58 to 76ch.
- **Label** (500, 0.9375rem): nav, room names, switch labels, label metadata, captions. Footnotes and notes at 0.875rem in faint ink.
- **Numeral** (250, 2.75rem, tabular): the large thin ordinals over the three undo routes.
- **Code** (0.875rem mono in commands; 0.8125rem / 1.65 in the terminal; 0.88em inline).

### Named Rules
**The Mono Means Code Rule.** The monospace stack appears only where the text is something you would type or read in a terminal: commands, flags, file names, dry-run output. Never for labels, numbers or decoration.

**The Weight Not Width Rule.** Titles get their density from weight (650 to 760) and negative tracking (-0.01 to -0.025em). Do not set `font-stretch`; the served file has no width axis.

## Layout

A centered column, max 1360px, with a fluid gutter (20 to 56px). The hall (first viewport) is a two-column grid at roughly 4:8: intro on the left (wordmark below the header, headline, lede, primary install button, the `npx` command), the lit exhibit on the right with its controls and wall label beneath. Below the hall, sections stack with fluid vertical padding (56 to 104px) and use asymmetric two-column splits (5:7 for the plan/terminal strip, 4:8 for install routes, 8:4 for the replica and its caption).

Structure is carried by hairline rules, not boxes: tables, wall-label rows, editor rows, route rows and the three undo routes all sit on 1px top borders.

Responsive behavior: at 1080px and below the hall shifts to 5:7 and the strip and replica collapse to one column; at 880px and below the hall becomes one column (two columns hold down to 881px); at 760px and below the undo routes, install routes, editor rows and the layer table all become single stacked blocks, and the header nav keeps only its last link. Install commands wrap rather than scroll.

The floor plan's size is the one fluid unit for the exhibit (92 to 148px); its overlap of the frame's lower-left corner, the controls' offset and the label indent are all derived from it.

## Elevation & Depth

Depth is lighting, not stacking. The wall is flat; the only lifted objects are exhibits, and they are lifted by long, soft, downward shadows plus light from above. Each exhibit has a spotlight behind it: a radial of the room color (34% mix) centered at 30% from the top, with a faint white core, so the frame is lit from above and its 1px edge takes the room color. The replica stage is lit the same way, with a soft room-colored uplight shadow above it. The terminal gets a single deep drop. Nothing else casts a shadow.

### Shadow Vocabulary
- **Exhibit hang** (`box-shadow: 0 50px 90px -40px rgb(0 0 0 / 0.85), 0 18px 36px -18px rgb(0 0 0 / 0.6), 0 0 0 1px color-mix(in oklab, var(--room) 30%, rgb(255 255 255 / 0.07))`): the main capture frame.
- **Replica hang** (`box-shadow: 0 40px 80px -40px rgb(0 0 0 / 0.8), 0 -24px 90px -40px color-mix(in oklab, var(--room) 45%, transparent), 0 0 0 1px color-mix(in oklab, var(--room) 30%, rgb(255 255 255 / 0.07))`): the live replica stage.
- **Terminal drop** (`box-shadow: 0 30px 60px -36px rgb(0 0 0 / 0.9)`): the dry-run sample.

### Named Rules
**The Lit From Above Rule.** An exhibit is lit by a room-colored spotlight above and behind it, and its edge takes the room color. Do not light from below or from the sides, and do not use colored drop shadows.

**The Flat Wall Rule.** Buttons, commands, notes, tables and labels never cast shadows. Only exhibits and the terminal are lifted.

## Shapes

Gently softened rectangles throughout: 4px for inline code chips and focus rings, 6px for copy buttons and the skip link, 8px for buttons, commands and the caution note, 10px for exhibit frames and the terminal, a full pill for the switch. The one strong silhouette is the hexagon: the floor plan is the brand mark cut into six clipped triangles over a wall-colored hexagon backing, each triangle carrying the mark's own half-shade. Exhibits keep the capture's exact 1440:858 aspect ratio.

## Components

### Buttons
Quiet, solid and tactile.
- **Shape:** gently rounded (8px).
- **Primary:** ink fill, wall-colored text, 600 weight, 52px tall. One per view: the editor install action.
- **Hover / Focus:** primary brightens to pure white; secondary steps to the recessed wall with a faint-ink border. Pressing nudges down 1px. Focus is a 2px room-colored outline, offset 3px.
- **Secondary:** raised-wall fill, hairline border, 44px tall. Used for per-editor installs and "Load the live replica".

### Command line
A dark well holding one command, a dimmed non-selectable `$` prompt and a Copy button on the right (shown only when JavaScript runs). On copy the button says "Copied" and its border takes the room color for 1.8s. Install-route commands wrap instead of scrolling.

### Switch
A 36 by 22px pill on the recessed wall with a faint-ink knob; on, the track fills with ink and the knob turns wall-colored and slides 14px. Label in muted ink, ink when on. Used for Monochrome and the Layer 3 skin toggle.

### Navigation
Header: wordmark (28px brand mark, 700) left; text links in muted ink right, no underline, ink on hover. Footer: smaller wordmark, links, and a faint fine-print line, over a hairline.

### Room selector (signature)
Six text tabs as a radio group: faint ink at rest, muted on hover, ink when chosen with a 2px room-colored underline offset 8px. Paired with the floor plan, whose triangles are clickable labels for the same radios: unselected rooms sit at 34% opacity and 1.5px out from the atrium; the chosen room goes to full opacity and is struck 5.5px forward along its own axis. Pure CSS.

### Exhibit (signature)
The lit frame holds all six captures stacked; only the chosen one is visible. Switching crossfades the spotlight color while the new capture rises from dark (opacity 0.45s, brightness from 35% over 1.1s).

### Wall label (signature)
Museum label under the exhibit: room name (700, 1.625rem), the movement line in faint ink, a short curatorial paragraph in muted ink, then a Materials list (Type, Shape, Depth, Motion) as a two-column definition list on hairline rows, tabular numerals. Type, Shape and Motion are generated from each theme's token file at build; Depth is written by hand.

### Terminal sample
The darkest well, 10px corners, monospace at 0.8125rem / 1.65, muted text with bold ink for headings, a faint prompt and Darkroom Amber for the values that would change.

## Do's and Don'ts

### Do:
- **Do** keep the wall neutral (#15131c family) and let only the active room color appear, as light.
- **Do** light every exhibit from above with the room-colored spotlight and give its 1px edge the room color.
- **Do** show real captures as proof; image provenance is recorded in `apps/site/README.md` ("Where the images come from").
- **Do** build structure from hairline rules (1px, line color) instead of cards.
- **Do** keep every interaction working without JavaScript and turn every transition off under reduced motion.
- **Do** use the single ease `cubic-bezier(0.16, 1, 0.3, 1)` for all state changes.

### Don't:
- **Don't** fill page chrome (buttons, backgrounds, panels) with a room color.
- **Don't** borrow a room's devices for the wall: no hard offset shadows, uppercase HUD labels or glow on page chrome. Those belong to the captures.
- **Don't** use the monospace stack for anything that is not a command or code.
- **Don't** set `font-stretch` or a width axis on Archivo.
- **Don't** cast shadows from anything but exhibits and the terminal.
