---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Landing site (apps/site)

Mode: Persuade. Visitor: a developer who lives in the editor, arriving from a registry page, a post or the README. Job: believe that Sixfold changes the shape of the editor, not only its colors, and that it is safe to try; then install in one step for their editor. Proof on hand: real harness captures, the live lab replica, the greyscale difference test, and the three undo routes. No users, counts or testimonials exist; none may be implied. Constraints: plain static HTML/CSS (+ a little JS), Cloudflare Workers static assets, WCAG AA, reduced motion honoured, works without JS (links and screenshots), fast on mobile.

## Direction contract

THESIS: A gallery of six period rooms: the same room (the workbench) rebuilt in six design movements, lit like exhibits. Refuses the category default of headline + screenshot carousel + feature-card grid.

OWN-WORLD: Charcoal gallery walls (the brand's #15131C family), each exhibit lit by a soft spotlight falloff; museum wall labels (title, movement, a "Materials" line naming faces, radius, depth and motion, a short curatorial paragraph); the hexagonal brand mark drawn as the floor plan, six rooms around an atrium. One family (Archivo; the served file has no width axis, so titles are set heavy and tight at normal width); code in the platform monospace, only where it is code (Commit Mono was dropped: ~150 KB for a few command lines).

STORY: See one real room live, walk the six rooms by the floor plan, turn the lights to monochrome and see that shapes still differ, read what each layer touches and the three ways back, install with one button for their editor or one command.

FIRST VIEWPORT: Left third: wordmark, headline, one sentence, editor install buttons (primary), `npx sixfold` copy line. Right two thirds: a real VS Code 1.149 capture of the chosen room in a frame lit by that room's color, the hexagon floor plan overlapping its lower-left corner as the room selector, the six room names and the Monochrome switch beside it, the wall label below. Pure CSS (:has), works without JS. The live replica (lab DOM + skin, Layer 3 switch) moved to the Layers section, loaded on request: real captures are the stronger first proof and cost ~55 KB each. Signature interaction: switching rooms crossfades the spotlight color (@property --room) while the new capture rises from dark.

FORM: museum period rooms, candidate 7 of 7 (assigned by the roll); seed: 2d4478fadfada99c · raises: from the cathode stack, every room stays present on the plan and the chosen one is struck forward; from the darkroom, the dry run is shown as the test strip before anything commits; from the jacquard, each label's Type, Shape and Motion lines are generated from its token file at build (Depth is written by hand: its tokens are raw CSS shadows).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
