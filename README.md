# radocs

A small, vanilla, rad-based documentation framework. Renders a configurable
node tree as the spine of a project's docs and lazy-loads hand-authored,
visual page fragments — IKEA-instruction-manual style.

## What's in here

- `js/tree.js` — registers `rad.tree`. Lays out and renders a node tree.
- `js/connectors.js` — registers `rad.connectors`. Draws SVG paths between
  laid-out nodes (parent/child + arbitrary cross-edges).
- `js/lens.js` — registers `rad.lens`. Toggles which lens-tagged nodes are
  highlighted vs dimmed.
- `js/docpage.js` — registers `rad.docpage`. Fetches `pages/<id>.html`
  fragments into a content pane, syncs `location.hash`.
- `css/tree.css` — node + connector styling.
- `css/primitives.css` — the IKEA-panel CSS library
  (`.pixel-grid`, `.iso-grid`, `.axis`, `.callout`, …). Composable, vanilla.
- `css/theme.css` — CSS variables. Override these in your project.
- `templates/index.html` — copy this into your project's `docs/` folder as
  the host page.
- `schema/tree.schema.json` — documents the shape of `tree.json`.

## Dependencies

- The [rad](../) framework, with modules: `dom`, `element`, `vector`.
  radocs registers four new modules onto the global `rad` object using the
  same convention as the rest of rad.

## Usage in a project

1. Add radocs as a submodule under your project's `docs/` folder:
   `git submodule add <radocs-url> docs/radocs`
2. Copy `docs/radocs/templates/index.html` to `docs/index.html` and adjust
   the `<title>` and any project-specific paths (rad location, page count).
3. Author `docs/tree.json` (see `schema/tree.schema.json`).
4. Author page fragments under `docs/pages/<node-id>.html` using the
   primitive classes from `css/primitives.css`.

See `projects/ice/docs/` for a working reference.
