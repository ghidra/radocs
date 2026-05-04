// rad.tree — lays out and renders a node tree from a tree.json document.
//
// Layout: top-down, depth = row, x = tidy-tree first-walk (leaves get
// consecutive columns in DFS order, parents centered over their children).
// Nodes are rendered as absolute-positioned divs inside the container so
// rad.connectors can read getBoundingClientRect() to draw edges.

rad.tree = function (container, data, on_select) {
  return this.init(container, data, on_select);
};

rad.tree.prototype.init = function (container, data, on_select) {
  this.container = container;
  this.data = data;
  this.on_select = on_select || function () {};
  this.selected_id = null;
  this.layout = {};      // id -> { depth, col, x, y, w, h, el }
  this.node_w = 180;
  this.node_h = 64;
  this.col_gap = 36;
  this.row_gap = 64;
  this.pad = 24;
  this.compute_layout();
  this.render();
  return this;
};

// Walk the tree; assign depth and a column index to every node.
rad.tree.prototype.compute_layout = function () {
  var nodes = this.data.nodes;
  var root_id = this.data.root;
  var layout = {};
  var leaf_counter = { n: 0 };

  function walk(id, depth) {
    var node = nodes[id];
    if (!node) {
      console.warn("rad.tree: missing node id", id);
      return null;
    }
    var children = node.children || [];
    var entry = { id: id, depth: depth, col: 0 };
    layout[id] = entry;

    if (children.length === 0) {
      entry.col = leaf_counter.n;
      leaf_counter.n += 1;
    } else {
      var first = walk(children[0], depth + 1);
      var last = first;
      for (var i = 1; i < children.length; i++) {
        last = walk(children[i], depth + 1);
      }
      // center parent over its children's column range
      entry.col = (first.col + last.col) / 2;
    }
    return entry;
  }

  walk(root_id, 0);

  // Convert (col, depth) -> pixel (x, y).
  var max_col = 0;
  var max_depth = 0;
  for (var id in layout) {
    if (layout[id].col > max_col) max_col = layout[id].col;
    if (layout[id].depth > max_depth) max_depth = layout[id].depth;
  }

  var col_w = this.node_w + this.col_gap;
  var row_h = this.node_h + this.row_gap;
  for (var id2 in layout) {
    var e = layout[id2];
    e.x = this.pad + e.col * col_w;
    e.y = this.pad + e.depth * row_h;
    e.w = this.node_w;
    e.h = this.node_h;
  }

  this.layout = layout;
  this.bounds = {
    w: this.pad * 2 + max_col * col_w + this.node_w,
    h: this.pad * 2 + max_depth * row_h + this.node_h
  };
};

rad.tree.prototype.render = function () {
  var self = this;
  this.container.innerHTML = "";
  this.container.classList.add("radocs-tree");
  this.container.style.position = "relative";
  this.container.style.width = this.bounds.w + "px";
  this.container.style.height = this.bounds.h + "px";

  for (var id in this.layout) {
    var e = this.layout[id];
    var node = this.data.nodes[id];

    var el = document.createElement("div");
    el.className = "radocs-node";
    el.dataset.id = id;
    if (node.lens && node.lens.length) {
      el.dataset.lens = node.lens.join(" ");
    }
    if (!node.page) {
      el.classList.add("is-container");
    }
    el.style.left = e.x + "px";
    el.style.top = e.y + "px";
    el.style.width = e.w + "px";
    el.style.height = e.h + "px";

    var title = document.createElement("div");
    title.className = "radocs-node__title";
    title.textContent = node.title || id;
    el.appendChild(title);

    if (node.summary) {
      var sum = document.createElement("div");
      sum.className = "radocs-node__summary";
      sum.textContent = node.summary;
      el.appendChild(sum);
    }

    el.addEventListener("click", (function (nid) {
      return function () { self.select(nid); };
    })(id));

    this.container.appendChild(el);
    e.el = el;
  }
};

rad.tree.prototype.select = function (id) {
  if (this.selected_id && this.layout[this.selected_id]) {
    this.layout[this.selected_id].el.classList.remove("is-selected");
  }
  this.selected_id = id;
  if (this.layout[id]) {
    this.layout[id].el.classList.add("is-selected");
  }
  this.on_select(id, this.data.nodes[id]);
};

// Returns parent->child edges plus any explicit edges from data.edges.
rad.tree.prototype.get_edges = function () {
  var edges = [];
  var nodes = this.data.nodes;
  for (var id in nodes) {
    var children = nodes[id].children || [];
    for (var i = 0; i < children.length; i++) {
      edges.push({ from: id, to: children[i], kind: "tree" });
    }
  }
  if (this.data.edges) {
    for (var j = 0; j < this.data.edges.length; j++) {
      var e = this.data.edges[j];
      edges.push({ from: e.from, to: e.to, label: e.label, kind: "cross" });
    }
  }
  return edges;
};
