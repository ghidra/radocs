// rad.lens — renders a lens-toggle bar and applies a class on the tree
// container reflecting which lenses are currently active. CSS uses that
// class plus each node's data-lens attribute to dim off-lens nodes.

rad.lens = function (container, tree, on_change) {
  return this.init(container, tree, on_change);
};

rad.lens.prototype.init = function (container, tree, on_change) {
  this.container = container;
  this.tree = tree;
  this.on_change = on_change || function () {};
  this.lenses = (tree.data.lenses || []).slice();
  this.active = {};

  for (var i = 0; i < this.lenses.length; i++) {
    var l = this.lenses[i];
    this.active[l.id] = (l.default !== false);
  }
  this.render();
  this.apply();
  return this;
};

rad.lens.prototype.render = function () {
  var self = this;
  this.container.innerHTML = "";
  this.container.classList.add("radocs-lens");

  for (var i = 0; i < this.lenses.length; i++) {
    var l = this.lenses[i];
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "radocs-lens__btn";
    btn.dataset.lens = l.id;
    btn.textContent = l.label;
    if (this.active[l.id]) btn.classList.add("is-active");
    btn.addEventListener("click", (function (id) {
      return function () { self.toggle(id); };
    })(l.id));
    this.container.appendChild(btn);
  }
};

rad.lens.prototype.toggle = function (id) {
  this.active[id] = !this.active[id];
  var btn = this.container.querySelector('[data-lens="' + id + '"]');
  if (btn) btn.classList.toggle("is-active", this.active[id]);
  this.apply();
  this.on_change(this.active);
};

// Apply a `lens-active-<id>` class to the tree container for each active
// lens. CSS does the rest: nodes whose data-lens does not include any
// active lens get dimmed.
rad.lens.prototype.apply = function () {
  var tc = this.tree.container;
  for (var i = 0; i < this.lenses.length; i++) {
    var id = this.lenses[i].id;
    tc.classList.toggle("lens-active-" + id, !!this.active[id]);
  }
};
