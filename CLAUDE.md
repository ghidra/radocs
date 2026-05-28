# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working
with code in this repository.

## What radocs is

A small, vanilla, [rad](https://github.com/ghidra/rad)-based documentation
framework. It renders a configurable node tree as the spine of a project's
docs and lazy-loads hand-authored, visual page fragments — the goal is
**IKEA-instruction-manual** style pages: largely visual, CSS-driven, with
text where it earns its keep.

Designed to be pulled into any rad-using project as a git submodule under
that project's `docs/` folder. ICE
(`https://github.com/ghidra/ice` — `docs/radocs`) is the primary consumer
and the testbed for changes.

## Locked-in design decisions

These were settled during the initial plan. Don't relitigate without an
explicit ask from the user:

- **One tree, no lens filter** — a previous iteration shipped art/code
  lens toggles that dimmed off-lens nodes; that's been removed. Cross-
  discipline links stay visible by default and pages communicate
  visually rather than by audience tag.
- **SVG connectors, vanilla** — no libraries (no D3, no anything). One
  `<svg>` overlay per tree, paths drawn from `getBoundingClientRect()`.
  Reason: arbitrary cross-edges are needed and pure-CSS doesn't cover
  them; vanilla SVG is the smallest cost.
- **No build step** — files are loaded with `<script>` and `<link>` tags.
  No bundler, no transpile, no minify. Same vibe as rad itself.
- **CSS-driven primitives** — visual elements are CSS classes
  (`.step`, `.pixel-grid`, `.callout`, …), composed in hand-authored
  HTML page fragments. When a figure needs precise geometry (an iso
  projection, a dimensioned diagram), prefer inline SVG in the page —
  CSS transforms fight back. Only add a new primitive when the same
  shape repeats across multiple pages.
- **Pages live in the consumer project, not in radocs** — radocs ships
  the framework + primitive CSS; the project owns `tree.json`, `pages/`,
  and `index.html` (its host page).

## Architecture

### Four modules, one global

radocs registers four modules onto the global `rad` object using rad's
existing convention (`rad.tree = function () {}`, etc.). No changes to
rad itself are needed.

| File | Module | Responsibility |
|------|--------|----------------|
| `js/tree.js`       | `rad.tree`       | Compute layout (tidy-tree first walk: leaves get DFS column indices, parents centered over children). Render absolute-positioned node divs into a container. Track selection. Expose `get_edges()` (parent/child + `data.edges` cross-links). |
| `js/connectors.js` | `rad.connectors` | Create an SVG overlay inside the tree container. Draw orthogonal elbows for `kind:"tree"` edges, cubic bezier side-to-side for `kind:"cross"`. Redraw on resize. |
| `js/pan_zoom.js`   | `rad.pan_zoom`   | Wrap the tree wrap as a clipped viewport. CSS-transforms the inner container for pan (drag on background) and zoom (wheel around cursor); drag suppresses the trailing click so nodes don't accidentally select. Adds a +/-/fit/reset control bar. Pointer events for mouse + touch. |
| `js/docpage.js`    | `rad.docpage`    | Fetch `pages/<id>.html`, drop into a content pane, sync `location.hash`. |

### CSS

| File | Purpose |
|------|---------|
| `css/theme.css`      | CSS variables only. Override these in the consumer project for theming. |
| `css/tree.css`       | Tree node styling, selection state, edge stroke styles, content pane shell. |
| `css/primitives.css` | The IKEA-panel primitive library. Currently ships `.step`, `.pixel-grid`, `.callout`. |

### Data: `tree.json`

Schema in `schema/tree.schema.json`. Shape:

```json
{
  "title":  "Project Manual",
  "root":   "node-id",
  "nodes":  {
    "node-id": {
      "title":    "...",
      "summary":  "...",       // optional, shown on the tree node
      "page":     "page-id",   // optional; if absent, node is a container
      "children": ["..."]
    }
  },
  "edges": [{ "from": "a", "to": "b", "label": "..." }]
}
```

### Bootstrap flow

The host `index.html` (template at `templates/index.html`) does:

1. Load rad core + needed modules (`dom`, `element`, `vector`).
2. Load radocs JS (registers `rad.tree`/`connectors`/`pan_zoom`/`docpage`).
3. `fetch("tree.json")` → construct `rad.docpage`, `rad.tree`,
   `rad.connectors`, `rad.pan_zoom` (then `pan_zoom.fit_if_overflow()`).
4. On node click → `docpage.load(node.page)` and update hash.

## Conventions

- **Indent: 2 spaces, JS and CSS**. (rad core uses tabs/4-spaces; new
  radocs code is 2 spaces — keep new code consistent with the file
  you're editing.)
- **No external dependencies**. Period.
- **Modules attach to global `rad`** — same `rad.<thing> = function () {}`
  + `prototype` style as the rest of rad.
- **Don't add primitives speculatively**. Three pages with similar shape
  is fine; five is when it becomes a primitive.
- **Page fragments are HTML**, not JS-built DOM. Author them by hand.
  The point is direct control over the layout, not a templating engine.

## Dev workflow

There's no test suite. Verification is visual + static.

**Visual**: from a consumer project (e.g., ice), serve and open in browser.

```bash
cd ~/projects/ice
python3 -m http.server 8765
# open http://localhost:8765/docs/
```

**Static checks**:

```bash
node --check js/tree.js js/connectors.js js/pan_zoom.js js/docpage.js
python3 -c "import json; json.load(open('schema/tree.schema.json'))"
# and against any consumer's tree.json:
python3 -c "import json; json.load(open('../../tree.json'))"
```

**Working from the submodule**: this directory is its own git repo
(`git@github.com:ghidra/radocs.git`). Commits here are independent of
ice. After committing radocs changes, the parent project (ice) needs a
follow-up commit to bump its submodule pointer.

## V0 status

Shipped: tree layout + render, SVG connectors (parent/child elbows +
cross-edge curves), pan/zoom viewport (drag-to-pan, wheel-zoom around
cursor, +/-/fit/reset controls), page fragment loader, theme variables,
three CSS primitives (`.step`, `.pixel-grid`, `.callout`). Page-specific
figures (e.g. the iso projection on the coords page) use inline SVG.

Not yet built (and intentionally so until V0 proves out):
- More primitives (`.dimension`, `.exploded`, `.before-after`,
  `.arrow`, `.legend`). Add only when a real page needs them.
- Search, breadcrumbs, table-of-contents nav within a page.
- Content authoring/scaffolding skills (e.g., `docs-add-node`).

## Where the consumer project's content lives

Not in this repo. In ICE specifically:
- `ice/docs/tree.json`           — the node graph
- `ice/docs/pages/*.html`        — page fragments
- `ice/docs/index.html`          — host page (copy of `templates/index.html`)
- `ice/docs/assets/`             — project-specific images/sprites

ICE also has legacy docs at `ice/src/docs/` (`content.js` ~1164 lines,
plus topic pages including `sprite_sizes_and_coordinates.html`). These
are queued for migration into `ice/docs/pages/` but were intentionally
left in place during V0. When migrating, move to `ice/docs/_legacy/`
first rather than deleting — diff and verify before final removal.

## Self-check before finishing

- Did you run `node --check` on changed JS?
- If you touched `tree.json` shape, did you update `schema/tree.schema.json`?
- If you added a primitive, is there a real consumer page using it?
  (No speculative primitives.)
- Did you visually verify in a browser via the consumer project?
