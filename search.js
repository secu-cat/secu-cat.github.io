// Site search for the Zola build: no library, no third-party code. The search index
// (search.json in each language folder, written by scripts/build_zola.py) holds each
// page's title, address and text; it is fetched the first time the box is used.
// Every word typed must appear in the title or the text (case ignored); title hits
// come first. Arrow keys move through the results, Escape closes them.
(function () {
  "use strict";

  function setup(box) {
    var input = box.querySelector("input");
    var list = box.querySelector(".search-results");
    var index = null, loading = null;

    function load() {
      if (index || loading) return loading;
      loading = fetch(box.dataset.index)
        .then(function (r) { return r.json(); })
        .then(function (d) {
          index = d.map(function (p) {
            return { t: p.title, u: p.url, x: p.text, lt: p.title.toLowerCase(), lx: p.text.toLowerCase() };
          });
        })
        .catch(function () { index = []; });
      return loading;
    }

    function snippet(p, word) {
      var i = p.lx.indexOf(word);
      if (i < 0) return p.x.slice(0, 90);
      var start = Math.max(0, i - 30);
      return (start > 0 ? "…" : "") + p.x.slice(start, start + 100) + "…";
    }

    // the typed words in bold in the snippet (text nodes only, never HTML)
    function highlight(el, text, words) {
      var lower = text.toLowerCase(), i = 0;
      while (i < text.length) {
        var next = -1, len = 0;
        words.forEach(function (w) {
          var j = lower.indexOf(w, i);
          if (j >= 0 && (next < 0 || j < next)) { next = j; len = w.length; }
        });
        if (next < 0) { el.appendChild(document.createTextNode(text.slice(i))); break; }
        if (next > i) el.appendChild(document.createTextNode(text.slice(i, next)));
        var m = document.createElement("mark");
        m.textContent = text.slice(next, next + len);
        el.appendChild(m);
        i = next + len;
      }
    }

    function render() {
      var q = input.value.trim().toLowerCase();
      list.textContent = "";
      if (!q || !index) return;
      var words = q.split(/\s+/);
      var hits = index
        .map(function (p) {
          var score = 0;
          for (var i = 0; i < words.length; i++) {
            var inTitle = p.lt.indexOf(words[i]) >= 0;
            if (!inTitle && p.lx.indexOf(words[i]) < 0) return null;
            score += inTitle ? 10 : 1;
          }
          return { p: p, s: score };
        })
        .filter(Boolean)
        .sort(function (a, b) { return b.s - a.s; })
        .slice(0, 8);
      if (!hits.length) {
        var none = document.createElement("li");
        none.className = "none";
        none.textContent = box.dataset.empty;
        list.appendChild(none);
        return;
      }
      hits.forEach(function (h) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = h.p.u;
        var t = document.createElement("strong");
        t.textContent = h.p.t;
        var s = document.createElement("span");
        highlight(s, snippet(h.p, words[0]), words);
        a.appendChild(t);
        a.appendChild(s);
        li.appendChild(a);
        list.appendChild(li);
      });
    }

    input.addEventListener("focus", load);
    input.addEventListener("input", function () {
      var p = load();
      if (p) p.then(render); else render();
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { input.value = ""; list.textContent = ""; input.blur(); }
      if (e.key === "ArrowDown" || e.key === "Enter") {
        var first = list.querySelector("a");
        if (first) { e.preventDefault(); if (e.key === "Enter") location.href = first.href; else first.focus(); }
      }
    });
    list.addEventListener("keydown", function (e) {
      var links = Array.prototype.slice.call(list.querySelectorAll("a"));
      var i = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && i < links.length - 1) { e.preventDefault(); links[i + 1].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); if (i > 0) links[i - 1].focus(); else input.focus(); }
      if (e.key === "Escape") { list.textContent = ""; input.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (!box.contains(e.target)) list.textContent = "";
    });
    // "/" or Cmd/Ctrl+K jumps to the search box
    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
      if ((e.key === "/" && !typing) || (e.key === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        input.focus();
      }
    });
  }

  function init() {
    document.querySelectorAll(".search[data-index]").forEach(setup);
  }
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
