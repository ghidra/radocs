// rad.docpage — fetches a page fragment from `<pages_dir>/<page_id>.html`
// and drops it into a content pane. Syncs to location.hash so deep-links
// and back/forward work.

rad.docpage = function (pane, pages_dir) {
  return this.init(pane, pages_dir);
};

rad.docpage.prototype.init = function (pane, pages_dir) {
  this.pane = pane;
  this.pages_dir = pages_dir.replace(/\/?$/, "/");
  this.current = null;
  this.on_load = function () {};

  var self = this;
  window.addEventListener("hashchange", function () {
    var id = self.id_from_hash();
    if (id && id !== self.current) self.load(id);
  });
  return this;
};

rad.docpage.prototype.id_from_hash = function () {
  var h = (window.location.hash || "").replace(/^#/, "");
  return h ? decodeURIComponent(h) : null;
};

rad.docpage.prototype.load = function (page_id) {
  if (!page_id) return;
  var self = this;
  this.current = page_id;
  this.pane.classList.add("is-loading");

  var url = this.pages_dir + page_id + ".html";
  fetch(url, { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " for " + url);
      return r.text();
    })
    .then(function (html) {
      self.pane.innerHTML = html;
      self.pane.classList.remove("is-loading");
      self.pane.scrollTop = 0;
      if (window.location.hash.replace(/^#/, "") !== page_id) {
        // Use replaceState so each load doesn't pollute history when bootstrapping.
        history.replaceState(null, "", "#" + page_id);
      }
      self.on_load(page_id);
    })
    .catch(function (err) {
      self.pane.innerHTML =
        '<div class="radocs-error">' +
        '<h2>Page failed to load</h2>' +
        '<pre>' + (err && err.message ? err.message : err) + '</pre>' +
        '</div>';
      self.pane.classList.remove("is-loading");
    });
};
