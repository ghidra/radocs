// rad.connectors — draws an SVG overlay of edges between rendered tree
// nodes. Reads getBoundingClientRect() for each node, so this must run
// after rad.tree.render(). Re-runs on window resize.

rad.connectors = function (container, tree) {
  return this.init(container, tree);
};

rad.connectors.prototype.init = function (container, tree) {
  this.container = container;
  this.tree = tree;
  this.svg = null;
  this.create_svg();
  this.draw();
  var self = this;
  this._on_resize = function () { self.draw(); };
  window.addEventListener("resize", this._on_resize);
  return this;
};

rad.connectors.prototype.create_svg = function () {
  var ns = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "radocs-connectors");
  svg.style.position = "absolute";
  svg.style.left = "0";
  svg.style.top = "0";
  svg.style.width = "100%";
  svg.style.height = "100%";
  svg.style.pointerEvents = "none";
  // Insert before nodes so it sits behind them.
  this.container.insertBefore(svg, this.container.firstChild);
  this.svg = svg;
};

rad.connectors.prototype.draw = function () {
  var ns = "http://www.w3.org/2000/svg";
  var svg = this.svg;
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  svg.setAttribute("width", this.container.scrollWidth);
  svg.setAttribute("height", this.container.scrollHeight);
  svg.setAttribute("viewBox",
    "0 0 " + this.container.scrollWidth + " " + this.container.scrollHeight);

  var edges = this.tree.get_edges();
  for (var i = 0; i < edges.length; i++) {
    var e = edges[i];
    var from = this.tree.layout[e.from];
    var to = this.tree.layout[e.to];
    if (!from || !to) continue;

    var path = document.createElementNS(ns, "path");
    path.setAttribute("class", "radocs-edge radocs-edge--" + (e.kind || "tree"));
    path.setAttribute("fill", "none");
    path.setAttribute("d", this.path_for(from, to, e.kind));
    svg.appendChild(path);

    if (e.label) {
      var label = document.createElementNS(ns, "text");
      label.setAttribute("class", "radocs-edge-label");
      var midx = (from.x + from.w / 2 + to.x + to.w / 2) / 2;
      var midy = (from.y + from.h / 2 + to.y + to.h / 2) / 2;
      label.setAttribute("x", midx);
      label.setAttribute("y", midy);
      label.setAttribute("text-anchor", "middle");
      label.textContent = e.label;
      svg.appendChild(label);
    }
  }
};

// Orthogonal elbow for parent/child (vertical), cubic curve for cross-edges.
rad.connectors.prototype.path_for = function (from, to, kind) {
  var sx = from.x + from.w / 2;
  var sy = from.y + from.h;
  var tx = to.x + to.w / 2;
  var ty = to.y;

  if (kind === "cross") {
    // Curved cross-edge: side-to-side rather than top-to-bottom.
    var s_side = (to.x > from.x) ? from.x + from.w : from.x;
    var t_side = (to.x > from.x) ? to.x : to.x + to.w;
    var s_y = from.y + from.h / 2;
    var t_y = to.y + to.h / 2;
    var dx = (t_side - s_side) * 0.5;
    return "M " + s_side + " " + s_y +
           " C " + (s_side + dx) + " " + s_y +
           ", " + (t_side - dx) + " " + t_y +
           ", " + t_side + " " + t_y;
  }

  // Tree edge: vertical down, horizontal across midpoint, vertical down.
  var midy = (sy + ty) / 2;
  return "M " + sx + " " + sy +
         " V " + midy +
         " H " + tx +
         " V " + ty;
};

rad.connectors.prototype.destroy = function () {
  window.removeEventListener("resize", this._on_resize);
  if (this.svg && this.svg.parentNode) {
    this.svg.parentNode.removeChild(this.svg);
  }
};
