// rad.pan_zoom — turns a container into a pan-zoom viewport.
//
// `viewport` is the clipped frame (overflow: hidden, fixed size).
// `content` is the inner element that gets a CSS transform applied.
// Wheel zooms around the cursor; drag on background pans; drags larger
// than a few pixels suppress the trailing click so node selection isn't
// accidentally triggered. A small +/-/fit/reset control bar is added.

rad.pan_zoom = function (viewport, content, opts) {
  return this.init(viewport, content, opts);
};

rad.pan_zoom.prototype.init = function (viewport, content, opts) {
  this.viewport = viewport;
  this.content = content;
  this.opts = opts || {};
  this.min_scale = this.opts.min_scale || 0.25;
  this.max_scale = this.opts.max_scale || 3.0;
  this.scale = 1;
  this.tx = 0;
  this.ty = 0;

  this.viewport.classList.add("radocs-pan-zoom");
  this.content.style.transformOrigin = "0 0";
  this.apply();

  var self = this;
  this._on_wheel        = function (e) { self.on_wheel(e); };
  this._on_pointerdown  = function (e) { self.on_pointerdown(e); };
  this._on_pointermove  = function (e) { self.on_pointermove(e); };
  this._on_pointerup    = function (e) { self.on_pointerup(e); };
  this._on_click        = function (e) { self.on_click(e); };

  this.viewport.addEventListener("wheel", this._on_wheel, { passive: false });
  this.viewport.addEventListener("pointerdown", this._on_pointerdown);
  // Listen on window for move/up so a drag that leaves the viewport still
  // updates and terminates cleanly.
  window.addEventListener("pointermove", this._on_pointermove);
  window.addEventListener("pointerup", this._on_pointerup);
  window.addEventListener("pointercancel", this._on_pointerup);
  // Capture-phase click so we can swallow the trailing click after a drag
  // before it reaches a node's bubble-phase listener.
  this.viewport.addEventListener("click", this._on_click, true);

  this.create_controls();
  return this;
};

rad.pan_zoom.prototype.apply = function () {
  this.content.style.transform =
    "translate(" + this.tx + "px, " + this.ty + "px) scale(" + this.scale + ")";
};

// Set the scale while keeping the world point under (vx, vy) — viewport-
// local coords — fixed under the cursor. This is what makes wheel zoom
// feel correct.
rad.pan_zoom.prototype.set_scale_at = function (new_scale, vx, vy) {
  new_scale = Math.max(this.min_scale, Math.min(this.max_scale, new_scale));
  var wx = (vx - this.tx) / this.scale;
  var wy = (vy - this.ty) / this.scale;
  this.scale = new_scale;
  this.tx = vx - wx * this.scale;
  this.ty = vy - wy * this.scale;
  this.apply();
};

rad.pan_zoom.prototype.on_wheel = function (e) {
  e.preventDefault();
  var rect = this.viewport.getBoundingClientRect();
  var vx = e.clientX - rect.left;
  var vy = e.clientY - rect.top;
  // 1.0015^-deltaY: smooth, deltaMode-agnostic enough for wheel + trackpad.
  var factor = Math.pow(1.0015, -e.deltaY);
  this.set_scale_at(this.scale * factor, vx, vy);
};

rad.pan_zoom.prototype.on_pointerdown = function (e) {
  // Only initiate pan from the viewport background. Clicking a node or a
  // control should still behave normally.
  if (e.button !== undefined && e.button !== 0) return;
  if (e.target.closest && (
        e.target.closest(".radocs-node") ||
        e.target.closest(".radocs-pan-zoom__controls"))) return;
  this._drag = {
    pid: e.pointerId,
    mx: e.clientX, my: e.clientY,
    tx: this.tx, ty: this.ty,
    moved: 0
  };
};

rad.pan_zoom.prototype.on_pointermove = function (e) {
  if (!this._drag || e.pointerId !== this._drag.pid) return;
  var dx = e.clientX - this._drag.mx;
  var dy = e.clientY - this._drag.my;
  this._drag.moved = Math.max(this._drag.moved, Math.abs(dx) + Math.abs(dy));
  if (this._drag.moved > 3) {
    if (!this._panning) {
      this._panning = true;
      this.viewport.classList.add("is-panning");
    }
    this.tx = this._drag.tx + dx;
    this.ty = this._drag.ty + dy;
    this.apply();
  }
};

rad.pan_zoom.prototype.on_pointerup = function (e) {
  if (!this._drag || e.pointerId !== this._drag.pid) return;
  if (this._panning) {
    // The browser will fire a click after pointerup if mousedown/up share
    // a target. Suppress just that one with a flag cleared on next tick.
    this._suppress_click = true;
    var self = this;
    setTimeout(function () { self._suppress_click = false; }, 0);
  }
  this._panning = false;
  this._drag = null;
  this.viewport.classList.remove("is-panning");
};

rad.pan_zoom.prototype.on_click = function (e) {
  if (this._suppress_click) {
    e.stopPropagation();
    e.preventDefault();
    this._suppress_click = false;
  }
};

rad.pan_zoom.prototype.zoom_to = function (new_scale) {
  var rect = this.viewport.getBoundingClientRect();
  this.set_scale_at(new_scale, rect.width / 2, rect.height / 2);
};

rad.pan_zoom.prototype.reset = function () {
  this.scale = 1;
  this.tx = 0;
  this.ty = 0;
  this.apply();
};

rad.pan_zoom.prototype.fit = function () {
  var v = this.viewport;
  var c = this.content;
  // scrollWidth/scrollHeight are unscaled because transform-origin is 0 0
  // and we transform the content; the layout box reflects unscaled size.
  var cw = c.scrollWidth;
  var ch = c.scrollHeight;
  if (!cw || !ch) return;
  var pad = 16;
  var sw = (v.clientWidth  - pad * 2) / cw;
  var sh = (v.clientHeight - pad * 2) / ch;
  var s = Math.min(sw, sh);
  s = Math.max(this.min_scale, Math.min(this.max_scale, s));
  this.scale = s;
  this.tx = (v.clientWidth  - cw * s) / 2;
  this.ty = (v.clientHeight - ch * s) / 2;
  this.apply();
};

// Fit only if the content overflows the viewport at scale 1 — useful as
// an initial layout pass.
rad.pan_zoom.prototype.fit_if_overflow = function () {
  var v = this.viewport;
  var c = this.content;
  if (c.scrollWidth > v.clientWidth || c.scrollHeight > v.clientHeight) {
    this.fit();
  } else {
    // Center small trees inside a roomy viewport.
    this.tx = Math.max(0, (v.clientWidth  - c.scrollWidth)  / 2);
    this.ty = Math.max(0, (v.clientHeight - c.scrollHeight) / 2);
    this.apply();
  }
};

rad.pan_zoom.prototype.create_controls = function () {
  var bar = document.createElement("div");
  bar.className = "radocs-pan-zoom__controls";
  var self = this;
  function btn(label, title, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "radocs-pan-zoom__btn";
    b.textContent = label;
    b.title = title;
    b.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
    bar.appendChild(b);
    return b;
  }
  btn("+",   "Zoom in",  function () { self.zoom_to(self.scale * 1.25); });
  btn("−", "Zoom out", function () { self.zoom_to(self.scale / 1.25); });
  btn("⤢", "Fit",     function () { self.fit(); });
  btn("1:1", "Reset",      function () { self.reset(); });
  this.viewport.appendChild(bar);
};

rad.pan_zoom.prototype.destroy = function () {
  this.viewport.removeEventListener("wheel", this._on_wheel);
  this.viewport.removeEventListener("pointerdown", this._on_pointerdown);
  window.removeEventListener("pointermove", this._on_pointermove);
  window.removeEventListener("pointerup", this._on_pointerup);
  window.removeEventListener("pointercancel", this._on_pointerup);
  this.viewport.removeEventListener("click", this._on_click, true);
};
