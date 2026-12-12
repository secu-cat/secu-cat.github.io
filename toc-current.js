// Marks the table-of-contents entry for the section being read (class "toc-current").
// Quartz's own "in-view" class is set on every heading above the bottom of the
// window, so it cannot tell which section you are in. Here the current section is
// the last heading that has scrolled past the top fifth of the window (or the last
// one when the page is scrolled to the bottom). Served from the blog itself.
(function () {
  "use strict";
  var links = [], heads = [], frame;
  // the entry just clicked stays marked until the reader scrolls on their own (near
  // the end of a page the browser cannot scroll it to the reading line)
  var pinned = null;

  function update() {
    frame = undefined;
    if (!heads.length) return;
    // the reading line: just below where a jump to a heading lands (the page's
    // scroll-padding-top), or the top fifth of the window if the page sets none
    var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    var line = isNaN(pad) ? window.innerHeight * 0.2 : pad + 12;
    var cur = 0;
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getBoundingClientRect().top <= line) cur = i;
      else break;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = heads.length - 1;
    var id = pinned || heads[cur].id;
    links.forEach(function (a) {
      var on = a.getAttribute("data-for") === id;
      if (on !== a.classList.contains("toc-current")) {
        a.classList.toggle("toc-current", on);
        if (on) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
        if (on && !pinned) keepVisible(a); // a clicked entry is already in view
      }
    });
  }

  // Keep the marked entry in view: scroll whatever holds the list (the list itself on
  // Quartz, the right sidebar on the Zola site) so the entry sits a third of the way down.
  function scroller(el) {
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var oy = getComputedStyle(p).overflowY;
      if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight) return p;
    }
    return null;
  }

  function keepVisible(a) {
    var box = scroller(a);
    if (!box) return;
    var r = a.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.top < b.top + 40 || r.bottom > b.bottom - 40) {
      // instant: Chrome cancels the page's own smooth scroll when another starts
      box.scrollTo({ top: box.scrollTop + (r.top - b.top) - box.clientHeight / 3, behavior: "instant" });
    }
  }

  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(update);
  }

  function setup() {
    links = Array.prototype.slice.call(document.querySelectorAll("ul.toc-content a[data-for]"));
    var seen = {};
    heads = [];
    links.forEach(function (a) {
      var id = a.getAttribute("data-for");
      var h = id && !seen[id] && document.getElementById(id);
      if (h) {
        seen[id] = true;
        heads.push(h);
      }
    });
    heads.sort(function (x, y) {
      return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    schedule();
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("ul.toc-content a[data-for]");
    if (a) { pinned = a.getAttribute("data-for"); schedule(); }
  });
  ["wheel", "touchmove", "keydown"].forEach(function (type) {
    window.addEventListener(type, function () { if (pinned) { pinned = null; schedule(); } }, { passive: true });
  });
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  document.addEventListener("nav", setup); // Quartz fires this after every page load
  if (document.readyState !== "loading") setup();
  else document.addEventListener("DOMContentLoaded", setup);
})();
